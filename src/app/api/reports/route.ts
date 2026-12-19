import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth/session'
import { requireActiveAdmin } from '@/lib/auth/admin'
import { REPORT_REASONS, REPORT_STATUSES, ReportReason, ReportStatus } from '@/lib/types'
import {
  listingsFindById,
  reportsListAll,
  reportsCreate,
  reportsUpdateStatus,
  reportsFindByUserAndListing,
  reportsHasOpenUserReport,
  adminActivityCreate,
  usersFindById,
} from '@/lib/data/supabaseDataAccess'

export async function GET(request: NextRequest) {
  const admin = await requireActiveAdmin(request)
  if (!admin.ok) return admin.response

  try {
    const reports = await reportsListAll()
    return NextResponse.json(reports)
  } catch (err) {
    console.error('GET /api/reports error:', err)
    return NextResponse.json({ error: 'Failed to load reports' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request)
    if (!session) {
      return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
    }

    const sessionUser = await usersFindById(session.userId)
    if (sessionUser?.accountState === 'suspended') {
      return NextResponse.json({ error: 'Your account is suspended' }, { status: 403 })
    }

    const body = await request.json()
    const listingId = String(body?.listingId || '').trim()
    const reportedUserId = String(body?.reportedUserId || '').trim()
    const reason = body?.reason as ReportReason
    const notes = String(body?.notes || '').trim()
    const includeSeller = Boolean(body?.includeSeller)

    if (!listingId && !reportedUserId) {
      return NextResponse.json({ error: 'A listing or a user is required' }, { status: 400 })
    }
    if (!REPORT_REASONS.includes(reason)) {
      return NextResponse.json({ error: 'Invalid report reason' }, { status: 400 })
    }
    if (notes.length > 500) {
      return NextResponse.json({ error: 'Notes must be 500 characters or less' }, { status: 400 })
    }

    // Reporting a user directly — no listing involved (e.g. DM harassment
    // after a sale, or abuse with no listing attached at all).
    if (!listingId) {
      const reportedUser = await usersFindById(reportedUserId)
      if (!reportedUser) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 })
      }
      if (reportedUserId === session.userId) {
        return NextResponse.json({ error: 'You cannot report yourself' }, { status: 400 })
      }

      if (await reportsHasOpenUserReport(session.userId, reportedUserId)) {
        return NextResponse.json({ error: 'You already have an open report about this user' }, { status: 409 })
      }

      const report = await reportsCreate({
        listingId: null,
        sellerId: reportedUserId,
        reportedByUserId: session.userId,
        reason,
        notes: notes || undefined,
        includeSeller: true,
      })

      return NextResponse.json(report, { status: 201 })
    }

    const listing = await listingsFindById(listingId)
    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 })
    }
    if (listing.sellerId === session.userId) {
      return NextResponse.json({ error: 'You cannot report your own listing' }, { status: 400 })
    }

    const existingReport = await reportsFindByUserAndListing(session.userId, listingId)
    if (existingReport) {
      return NextResponse.json({ error: 'You have already reported this listing' }, { status: 409 })
    }

    const report = await reportsCreate({
      listingId: listing.id,
      sellerId: listing.sellerId,
      reportedByUserId: session.userId,
      reason,
      notes: notes || undefined,
      includeSeller,
    })

    return NextResponse.json(report, { status: 201 })
  } catch (err) {
    console.error('POST /api/reports error:', err)
    return NextResponse.json({ error: 'Failed to submit report' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireActiveAdmin(request)
    if (!admin.ok) return admin.response
    const { session } = admin

    const body = await request.json()
    const reportId = String(body?.reportId || '').trim()
    const status = body?.status as ReportStatus

    if (!reportId) {
      return NextResponse.json({ error: 'reportId is required' }, { status: 400 })
    }
    if (!REPORT_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Invalid report status' }, { status: 400 })
    }

    const updated = await reportsUpdateStatus(reportId, status)
    if (!updated) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 })
    }

    await adminActivityCreate({
      actorUserId: session.userId,
      actorDisplayName: session.displayName,
      action:
        status === 'reviewed'
          ? 'report-reviewed'
          : status === 'resolved'
          ? 'report-resolved'
          : 'report-reopened',
      targetType: 'report',
      targetId: updated.id,
      notes: updated.listingId ? `${updated.reason} (${updated.listingId})` : `${updated.reason} (user report)`,
    })

    return NextResponse.json(updated)
  } catch (err) {
    console.error('PATCH /api/reports error:', err)
    return NextResponse.json({ error: 'Failed to update report' }, { status: 500 })
  }
}
