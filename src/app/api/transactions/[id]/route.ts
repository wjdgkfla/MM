import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth/session'
import { PICKUP_ZONES } from '@/lib/types'
import { notifyCancelled, notifyCompletion } from '@/lib/saleNotifications'
import {
  transactionsCancel,
  transactionsCancelMeetup,
  transactionsConfirmCompletion,
  transactionsConfirmMeetup,
  transactionsFindById,
  transactionsProposeMeetup,
} from '@/lib/data/supabaseDataAccess'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getSessionFromRequest(request)
    if (!session) return NextResponse.json({ error: 'Sign in required' }, { status: 401 })

    const transaction = await transactionsFindById(id)
    if (!transaction) return NextResponse.json({ error: 'Transaction not found' }, { status: 404 })
    if (transaction.buyerId !== session.userId && transaction.sellerId !== session.userId) {
      return NextResponse.json({ error: 'Not a participant in this transaction' }, { status: 403 })
    }
    return NextResponse.json(transaction)
  } catch (err) {
    console.error('GET /api/transactions/[id] error:', err)
    return NextResponse.json({ error: 'Failed to load transaction' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getSessionFromRequest(request)
    if (!session) return NextResponse.json({ error: 'Sign in required' }, { status: 401 })

    const transaction = await transactionsFindById(id)
    if (!transaction) return NextResponse.json({ error: 'Transaction not found' }, { status: 404 })
    if (transaction.buyerId !== session.userId && transaction.sellerId !== session.userId) {
      return NextResponse.json({ error: 'Not a participant in this transaction' }, { status: 403 })
    }

    const body = await request.json()
    const { action } = body

    // Meetup actions rewrite status/meetup fields, so they must never touch a finished sale.
    const isFinished = transaction.status === 'completed' || transaction.status === 'cancelled'

    if (action === 'propose-meetup') {
      const { meetupZone, meetupTime } = body
      if (!PICKUP_ZONES.includes(meetupZone)) {
        return NextResponse.json({ error: 'Invalid meetupZone' }, { status: 400 })
      }
      if (typeof meetupTime !== 'string' || Number.isNaN(Date.parse(meetupTime))) {
        return NextResponse.json({ error: 'Invalid meetupTime' }, { status: 400 })
      }
      if (isFinished) {
        return NextResponse.json({ error: 'This transaction is no longer active' }, { status: 409 })
      }
      const updated = await transactionsProposeMeetup(id, meetupZone, meetupTime, session.userId)
      if (!updated) return NextResponse.json({ error: 'Could not propose meetup' }, { status: 500 })
      return NextResponse.json(updated)
    }

    if (action === 'confirm-meetup') {
      if (isFinished) {
        return NextResponse.json({ error: 'This transaction is no longer active' }, { status: 409 })
      }
      if (!transaction.meetupZone || !transaction.meetupTime) {
        return NextResponse.json({ error: 'No meetup has been proposed yet' }, { status: 409 })
      }
      if (transaction.meetupProposedBy === session.userId) {
        return NextResponse.json({ error: 'The other person needs to confirm the time you proposed' }, { status: 409 })
      }
      const { meetupZone, meetupTime } = body
      if (typeof meetupZone !== 'string' || typeof meetupTime !== 'string') {
        return NextResponse.json({ error: 'Invalid meetup' }, { status: 400 })
      }
      const updated = await transactionsConfirmMeetup(id, meetupZone, meetupTime)
      if (!updated) {
        return NextResponse.json({ error: 'The meetup changed. Reload and check the new time.' }, { status: 409 })
      }
      return NextResponse.json(updated)
    }

    if (action === 'cancel-meetup') {
      if (isFinished) {
        return NextResponse.json({ error: 'This transaction is no longer active' }, { status: 409 })
      }
      const updated = await transactionsCancelMeetup(id)
      if (!updated) return NextResponse.json({ error: 'Could not cancel meetup' }, { status: 500 })
      return NextResponse.json(updated)
    }

    if (action === 'confirm-completion') {
      try {
        const updated = await transactionsConfirmCompletion(id, session.userId)
        // Repeat clicks must not notify again.
        const alreadyConfirmed =
          transaction.status === 'completed' ||
          (transaction.buyerId === session.userId ? transaction.buyerConfirmedAt : transaction.sellerConfirmedAt)
        if (!alreadyConfirmed) await notifyCompletion(updated, session.userId)
        // Someone who just completed a sale has not reviewed it yet.
        return NextResponse.json({ ...updated, canReview: !alreadyConfirmed && updated.status === 'completed' })
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Could not confirm completion'
        return NextResponse.json({ error: message }, { status: 409 })
      }
    }

    if (action === 'cancel') {
      if (isFinished) {
        return NextResponse.json({ error: 'This transaction is no longer active' }, { status: 409 })
      }
      const role = transaction.buyerId === session.userId ? 'buyer' : 'seller'
      try {
        const updated = await transactionsCancel(id, `Cancelled by ${role}`)
        await notifyCancelled(updated, session.userId)
        return NextResponse.json(updated)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Could not cancel the sale'
        return NextResponse.json({ error: message }, { status: 409 })
      }
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (err) {
    console.error('PATCH /api/transactions/[id] error:', err)
    return NextResponse.json({ error: 'Failed to update transaction' }, { status: 500 })
  }
}
