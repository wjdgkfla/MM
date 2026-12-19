'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { SellerTrustCard } from '@/components/SellerTrustCard'
import { SellerRating } from '@/components/SellerRating'
import { RatingForm } from '@/components/RatingForm'
import { StatusBadge } from '@/components/StatusBadge'
import { TrustCues } from '@/components/TrustCues'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import {
  CATEGORY_LABELS,
  CONDITION_LABELS,
  LOCATION_LABELS,
  placeLabel,
  Listing,
  REPORT_REASON_LABELS,
  ReportReason,
  PublicSeller,
  formatPrice,
} from '@/lib/types'
import { formatPostedDate, formatRecency } from '@/lib/time'
import { useFavorites } from '@/lib/useFavorites'
import { isCampusMeetupRecommended, ReputationStats } from '@/lib/trust'
import { useAuthSession } from '@/lib/auth/useAuthSession'
import { showToast } from '@/components/Toast'
import { ListingPhotoGallery } from '@/components/ListingPhotoGallery'

const FALLBACK_IMAGE = '/listings/no-photo.svg'

type ListingDetailResponse = {
  listing: Listing
  seller: PublicSeller | null
  sellerListingCount: number
  sellerReputation: ReputationStats
  myReview: { transactionId: string; eligible: boolean } | null
}

const EMPTY_REPUTATION: ReputationStats = {
  completedTransactionCount: 0,
  reviewCount: 0,
  positiveReviewPercentage: 0,
}

const statusActionsByCurrentStatus: Record<
  Listing['status'],
  Array<{ label: string; nextStatus: Listing['status'] }>
> = {
  available: [{ label: 'Mark reserved', nextStatus: 'reserved' }],
  reserved: [
    { label: 'Mark available', nextStatus: 'available' },
    { label: 'Mark sold', nextStatus: 'sold' },
  ],
  sold: [{ label: 'Relist as available', nextStatus: 'available' }],
}

export default function ItemPageClient() {
  const { t, tr } = useLocale()
  const router = useRouter()
  const params = useParams<{ id: string }>()
  const [listing, setListing] = useState<Listing | null>(null)
  const [seller, setSeller] = useState<PublicSeller | null>(null)
  const [sellerListingCount, setSellerListingCount] = useState(0)
  const [sellerReputation, setSellerReputation] = useState<ReputationStats>(EMPTY_REPUTATION)
  const [myReview, setMyReview] = useState<ListingDetailResponse['myReview']>(null)
  const [loading, setLoading] = useState(true)
  const [actionBusy, setActionBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [showOfferModal, setShowOfferModal] = useState(false)
  const [offerAmount, setOfferAmount] = useState('')
  const [offerSending, setOfferSending] = useState(false)
  const [offerFeedback, setOfferFeedback] = useState('')
  const offerInputRef = useRef<HTMLInputElement>(null)
  const [showReportForm, setShowReportForm] = useState(false)
  const [reportReason, setReportReason] = useState<ReportReason>('scam-concern')
  const [reportNotes, setReportNotes] = useState('')
  const [includeSellerInReport, setIncludeSellerInReport] = useState(false)
  const [reportSubmitting, setReportSubmitting] = useState(false)
  const [reportFeedback, setReportFeedback] = useState('')
  const [watchingPrice, setWatchingPrice] = useState(false)

  const { session } = useAuthSession()
  const { isSaved, toggleFavorite } = useFavorites(session?.userId)

  // Close offer modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showOfferModal) {
        setShowOfferModal(false)
        setOfferFeedback('')
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [showOfferModal])

  // Focus the offer input when modal opens
  useEffect(() => {
    if (showOfferModal) {
      setTimeout(() => offerInputRef.current?.focus(), 50)
    }
  }, [showOfferModal])

  useEffect(() => {
    if (!params?.id) return

    setLoading(true)
    fetch(`/api/listings/${params.id}`)
      .then((res) => {
        if (!res.ok) throw new Error('Not found')
        return res.json() as Promise<ListingDetailResponse>
      })
      .then(async (data) => {
        setListing(data.listing)
        setSeller(data.seller)
        setSellerListingCount(data.sellerListingCount || 0)
        setSellerReputation(data.sellerReputation || EMPTY_REPUTATION)
        setMyReview(data.myReview || null)
      })
      .catch(() => {
        setListing(null)
        setSeller(null)
        setSellerListingCount(0)
        setSellerReputation(EMPTY_REPUTATION)
        setMyReview(null)
      })
      .finally(() => setLoading(false))
  }, [params?.id])

  const gallery = useMemo(() => {
    if (!listing) return [FALLBACK_IMAGE]

    const candidates = listing.imageUrls.filter(Boolean) as string[]
    const deduped = Array.from(new Set(candidates))
    return deduped.length > 0 ? deduped : [FALLBACK_IMAGE]
  }, [listing])

  // Seed the watch-state toggle from the user's existing price watches so a
  // returning user sees the correct "Watching price" state instead of always
  // starting from "Watch price drop".
  useEffect(() => {
    if (!session || !listing) return
    let cancelled = false
    fetch('/api/price-watches')
      .then((res) => (res.ok ? res.json() : []))
      .then((watches: { listingId: string }[]) => {
        if (cancelled) return
        if (Array.isArray(watches)) {
          setWatchingPrice(watches.some((w) => w.listingId === listing.id))
        }
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [session, listing])

  if (loading) {
    return (
      <div className="max-w-content mx-auto px-4 py-8">
        <div className="bg-[var(--m-soft)] rounded-2xl aspect-[4/3] animate-pulse" />
        <div className="mt-6 h-8 bg-[var(--m-soft)] rounded animate-pulse w-2/3" />
        <div className="mt-4 h-4 bg-[var(--m-soft)] rounded animate-pulse w-1/3" />
      </div>
    )
  }

  if (!listing) {
    return (
      <div className="max-w-narrow mx-auto px-4 py-16 text-center">
        <p className="text-[var(--m-muted)] text-lg">{tr('Listing not found')}</p>
        <Link href="/" className="mt-4 inline-block font-medium text-[var(--m-green)]">{tr('Back to listings')}</Link>
      </div>
    )
  }

  const priceLabel = formatPrice(listing.price, listing.category)
  const isSublease = listing.category === 'sublease'
  const listingIsSaved = isSaved(listing.id)
  const signInRedirect = `/sign-in?redirect=${encodeURIComponent(`/item/${listing.id}`)}`
  const isOwnListing = Boolean(session && session.userId === listing.sellerId)
  const isSoldListing = listing.status === 'sold'
  const sellerStatusActions = statusActionsByCurrentStatus[listing.status]

  const handleStatusChange = async (nextStatus: Listing['status']) => {
    if (listing.status === 'reserved' && nextStatus === 'available' && !window.confirm(tr(t('sale.relistConfirm')))) return
    setActionError('')
    setActionBusy(true)
    try {
      const res = await fetch(`/api/listings/${listing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      })
      if (!res.ok) {
        const payload = await res.json().catch(() => null)
        throw new Error(payload?.error || 'Could not update listing status')
      }
      const updated = (await res.json()) as Listing
      setListing(updated)
      showToast(`Listing marked as ${nextStatus}`)
    } catch (statusError) {
      setActionError(statusError instanceof Error ? statusError.message : 'Could not update listing status')
    } finally {
      setActionBusy(false)
    }
  }

  const handleDelete = async () => {
    const ok = window.confirm(tr('Delete this listing? It will be permanently removed from Mason Market.'))
    if (!ok) return

    setActionError('')
    setActionBusy(true)
    try {
      const res = await fetch(`/api/listings/${listing.id}`, { method: 'DELETE' })
      if (!res.ok) {
        const payload = await res.json().catch(() => null)
        throw new Error(payload?.error || 'Could not archive listing')
      }
      showToast('Listing archived')
      router.push('/my-listings')
      router.refresh()
    } catch (deleteError) {
      setActionError(deleteError instanceof Error ? deleteError.message : 'Could not archive listing')
      setActionBusy(false)
    }
  }

  const handleMakeOffer = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!session) { router.push(signInRedirect); return }
    const amount = Number(offerAmount)
    if (!amount || amount < 1) { setOfferFeedback('Enter a valid offer amount (minimum $1).'); return }
    if (amount > 100000) { setOfferFeedback('Offer cannot exceed $100,000.'); return }
    setOfferSending(true)
    setOfferFeedback('')
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId: listing.id,
          toUserId: listing.sellerId,
          body: `I'd like to offer $${amount} for this item.`,
          type: 'offer',
          offerAmount: amount,
        }),
      })
      if (!res.ok) {
        const payload = await res.json().catch(() => null)
        throw new Error(payload?.error || 'Could not send offer')
      }
      setShowOfferModal(false)
      setOfferAmount('')
      router.push(`/messages?listingId=${listing.id}`)
    } catch (err) {
      setOfferFeedback(err instanceof Error ? err.message : 'Could not send offer')
    } finally {
      setOfferSending(false)
    }
  }

  const handleSubmitReport = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!session) {
      router.push(signInRedirect)
      return
    }

    setReportSubmitting(true)
    setReportFeedback('')
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId: listing.id,
          reason: reportReason,
          notes: reportNotes.trim(),
          includeSeller: includeSellerInReport,
        }),
      })

      if (!res.ok) {
        const payload = await res.json().catch(() => null)
        throw new Error(payload?.error || 'Could not submit report')
      }

      setReportFeedback('Thanks. Your report was submitted to Mason Market moderation.')
      setReportNotes('')
      setIncludeSellerInReport(false)
      setShowReportForm(false)
      showToast('Report submitted to moderation')
    } catch (reportError) {
      setReportFeedback(reportError instanceof Error ? reportError.message : 'Could not submit report')
    } finally {
      setReportSubmitting(false)
    }
  }

  const togglePriceWatch = async () => {
    if (!session) {
      router.push(signInRedirect)
      return
    }
    const method = watchingPrice ? 'DELETE' : 'POST'
    const url = watchingPrice ? `/api/price-watches?listingId=${listing.id}` : '/api/price-watches'
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: method === 'POST' ? JSON.stringify({ listingId: listing.id }) : undefined,
      })
      if (!res.ok) {
        showToast('Could not update price watch. Please try again.', 'error')
        return
      }
      setWatchingPrice((current) => !current)
    } catch {
      showToast('Could not update price watch. Please try again.', 'error')
    }
  }

  const primaryCta = isSoldListing && !isOwnListing ? (
                  <button type="button" disabled className="w-full h-12 rounded-2xl text-white font-bold text-[14px] flex items-center justify-center gap-2 cursor-not-allowed opacity-60" style={{ background: 'var(--m-ink)' }}>{tr('Listing sold')}</button>
                ) : session ? (
                  isOwnListing ? (
                    <Link href="/messages" className="w-full h-12 rounded-2xl text-white font-bold text-[14px] flex items-center justify-center gap-2 transition-opacity hover:opacity-90" style={{ background: 'var(--m-ink)' }}>{tr('View buyer messages')}</Link>
                  ) : (
                    <Link href={`/messages?listingId=${listing.id}&quick=available`} className="w-full h-12 rounded-2xl text-white font-bold text-[14px] flex items-center justify-center gap-2 transition-opacity hover:opacity-90" style={{ background: 'var(--m-ink)' }}>
                      {t('item.stillAvailable')}
                    </Link>
                  )
                ) : (
                  <Link href={signInRedirect} className="w-full h-12 rounded-2xl text-white font-bold text-[14px] flex items-center justify-center gap-2 transition-opacity hover:opacity-90" style={{ background: 'var(--m-ink)' }}>{tr('Sign in to message')}</Link>
                )

  return (
    <div className="max-w-content mx-auto px-4 py-8 pb-28 lg:max-w-wide lg:px-6 lg:pb-8 lg:pt-5">
      <Link href="/" className="mb-6 inline-flex items-center gap-1 text-sm text-[var(--m-muted)] hover:text-[var(--m-green)]">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>{tr('Back to Mason Market')}</Link>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:grid-rows-[auto_auto_1fr] lg:gap-x-8 lg:gap-y-5">
        <section className="min-w-0 lg:sticky lg:top-[88px] lg:col-start-1 lg:row-span-3 lg:row-start-1 lg:self-start">
          <ListingPhotoGallery images={gallery} title={listing.title} coverImageUrl={listing.coverImageUrl} />

        </section>

            <div className="lg:col-start-2 lg:row-start-1">
              <h1 className="font-display text-display-sm font-black leading-tight" style={{ color: 'var(--m-ink)' }}>
                {listing.title}
              </h1>
              {isSublease ? null : <p className="mt-2 text-sm text-[var(--m-muted)]">{tr('Condition: ')}{tr(CONDITION_LABELS[listing.condition])}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[var(--m-soft)] px-2 py-1 text-xs text-[var(--m-ink)]">
                  {tr(CATEGORY_LABELS[listing.category])}
                </span>
                <StatusBadge status={listing.status} />
              </div>
            </div>

          <div className="min-w-0 space-y-5 lg:col-start-2 lg:row-start-3">
            <div className="ui-surface p-5 sm:p-6">
              <h2 className="text-base font-semibold text-[var(--m-ink)]">{tr('Item details')}</h2>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[var(--m-ink)]">{listing.description}</p>
              {listing.category === 'textbooks' &&
              (listing.courseCode || listing.professorName || listing.edition || listing.bundleNotes) ? (
                <div className="mt-4 rounded-xl border bg-[var(--m-soft)] p-3" style={{ borderColor: 'var(--m-line)' }}>
                  <p className="text-sm font-medium text-[var(--m-ink)]">{tr('Course material details')}</p>
                  <div className="mt-2 space-y-1 text-sm text-[var(--m-ink)]">
                    {listing.courseCode ? <p>{tr('Course: ')}{listing.courseCode}</p> : null}
                    {listing.professorName ? <p>{tr('Professor: ')}{listing.professorName}</p> : null}
                    {listing.edition ? <p>{tr('Edition: ')}{listing.edition}</p> : null}
                    {listing.bundleNotes ? <p>{tr('Bundle notes: ')}{listing.bundleNotes}</p> : null}
                  </div>
                </div>
              ) : null}
              {listing.tags.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {listing.tags.map((tag) => (
                    <span key={tag} className="rounded-full bg-[var(--m-green-soft)] px-2.5 py-1 text-xs text-[var(--m-ink)]">
                      #{tag}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="ui-surface p-5 sm:p-6">
              <h2 className="text-base font-semibold text-[var(--m-ink)]">{tr('Trust & safety')}</h2>
              {isSublease ? <p className="mt-3 text-sm text-[var(--m-ink)]">{t('sublease.safety')}</p> : null}
              {isSublease ? null : (
              <div className="mt-3 flex flex-wrap gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--m-soft)] px-2.5 py-1 text-xs font-medium text-[var(--m-ink)]"
                  title={tr('GMU-only marketplace. Only verified university emails can post or message.')}
                >
                  <svg viewBox="0 0 24 24" className="h-3 w-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg>{tr('GMU-only')}</span>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--m-soft)] px-2.5 py-1 text-xs font-medium text-[var(--m-ink)]"
                  title={
                    isCampusMeetupRecommended(listing.pickupZone)
                      ? tr('Campus meetup recommended for first-time exchanges.')
                      : tr('This listing uses off-campus meetup. Choose a busy public location.')
                  }
                >
                  <svg viewBox="0 0 24 24" className="h-3 w-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
                  {isCampusMeetupRecommended(listing.pickupZone) ? tr('Meet on campus') : tr('Meet in public')}
                </span>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--m-soft)] px-2.5 py-1 text-xs font-medium text-[var(--m-ink)]"
                  title={tr('Check the item before payment and meet in visible public areas.')}
                >
                  <svg viewBox="0 0 24 24" className="h-3 w-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg>{tr('Check before paying')}</span>
              </div>
              )}

              {!isOwnListing ? (
                <div className="mt-4 border-t pt-4" style={{ borderColor: 'var(--m-line)' }}>
                  <button
                    type="button"
                    onClick={() => {
                      if (!session) {
                        router.push(signInRedirect)
                        return
                      }
                      setShowReportForm((current) => !current)
                    }}
                    className="text-sm font-medium text-[var(--m-green)] hover:underline"
                  >
                    {showReportForm ? tr('Cancel report') : tr('Report this listing')}
                  </button>

                  {showReportForm ? (
                    <form onSubmit={handleSubmitReport} className="mt-3 space-y-3 rounded-xl border bg-[var(--m-soft)] p-3" style={{ borderColor: 'var(--m-line)' }}>
                      <div>
                        <label htmlFor="item-field-1" className="mb-1 block text-sm font-medium text-[var(--m-ink)]">{tr('Reason')}</label>
                        <select id="item-field-1"
                          value={reportReason}
                          onChange={(e) => setReportReason(e.target.value as ReportReason)}
                          className="ui-input"
                        >
                          {(Object.keys(REPORT_REASON_LABELS) as ReportReason[]).map((reason) => (
                            <option key={reason} value={reason}>
                              {tr(REPORT_REASON_LABELS[reason])}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="item-field-2" className="mb-1 block text-sm font-medium text-[var(--m-ink)]">{tr('Notes (optional)')}</label>
                        <textarea id="item-field-2"
                          rows={3}
                          maxLength={500}
                          value={reportNotes}
                          onChange={(e) => { setReportNotes(e.target.value); setReportFeedback('') }}
                          placeholder={tr('Share what looked suspicious or unsafe.')}
                          className="ui-input resize-none"
                        />
                      </div>

                      <label className="flex items-start gap-2 text-sm text-[var(--m-ink)]">
                        <input
                          type="checkbox"
                          checked={includeSellerInReport}
                          onChange={(e) => setIncludeSellerInReport(e.target.checked)}
                          className="mt-1 h-4 w-4"
                        />{tr('Also report seller behavior for moderator review.')}</label>

                      <button type="submit" disabled={reportSubmitting} className="ui-btn-secondary">
                        {reportSubmitting ? tr('Submitting...') : tr('Submit report')}
                      </button>
                    </form>
                  ) : null}

                  {reportFeedback ? (
                    <p className={`mt-2 text-xs ${reportFeedback.startsWith('Thanks') ? 'text-[var(--m-green)]' : 'text-red-700'}`}>
                      {tr(reportFeedback)}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[var(--m-ink)]">{tr('Seller profile')}</h2>
                <Link href={`/seller/${listing.sellerId}`} className="text-sm font-medium text-[var(--m-green)] hover:underline">{tr('View seller page')}</Link>
              </div>
              <SellerTrustCard seller={seller} sellerListingCount={sellerListingCount} reputation={sellerReputation} />
              <div className="mt-3">
                <SellerRating
                  sellerId={listing.sellerId}
                  compact
                  completedTransactionCount={sellerReputation.completedTransactionCount}
                />
              </div>
            </div>

            {myReview?.eligible && session ? (
              <div>
                <h2 className="mb-3 text-base font-semibold text-[var(--m-ink)]">{tr('Rate your experience')}</h2>
                <RatingForm
                  transactionId={myReview.transactionId}
                  onSuccess={() => setMyReview((current) => (current ? { ...current, eligible: false } : current))}
                />
              </div>
            ) : null}
          </div>

        <section className="min-w-0 lg:col-start-2 lg:row-start-2">
          <div className="space-y-3">
            <div className="rounded-[var(--r-lg)] border bg-white p-6" style={{ borderColor: 'var(--m-line)' }}>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <StatusBadge status={listing.status} />
              </div>

              <p className="font-display font-black text-[52px] leading-none tabular-nums" style={{ color: 'var(--m-ink)' }}>
                {tr(priceLabel)}
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-3">
                {listing.favoriteCount > 0 ? (
                  <span className="flex items-center gap-1 text-sm text-[var(--m-muted)]">
                    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                      <path fill="currentColor" d="M12.1 20.3c-.1 0-.2 0-.3-.1C7 17.4 4 14.8 4 11.5 4 8.8 6 7 8.5 7c1.5 0 2.8.7 3.6 1.8C13 7.7 14.3 7 15.8 7 18.3 7 20.3 8.8 20.3 11.5c0 3.3-3 5.9-7.8 8.7-.2.1-.3.1-.4.1z"/>
                    </svg>
                    {listing.favoriteCount} {listing.favoriteCount === 1 ? 'person' : 'people'}{tr(' saved this')}</span>
                ) : null}
                {(listing.viewCount ?? 0) > 0 ? (
                  <span className="flex items-center gap-1 text-sm text-[var(--m-muted)]">
                    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                      <path fill="currentColor" d="M12 5C7 5 2.7 8.1 1 12.5 2.7 16.9 7 20 12 20s9.3-3.1 11-7.5C21.3 8.1 17 5 12 5zm0 12.5c-2.8 0-5-2.2-5-5s2.2-5 5-5 5 2.2 5 5-2.2 5-5 5zm0-8a3 3 0 100 6 3 3 0 000-6z"/>
                    </svg>
                    {tr(`${listing.viewCount ?? 0} ${listing.viewCount === 1 ? 'view' : 'views'}`)}
                  </span>
                ) : null}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--m-soft)] px-2.5 py-1 text-xs font-medium text-[var(--m-ink)]"
                  title={`${LOCATION_LABELS[listing.campusLocation]} - ${placeLabel(listing.pickupZone, listing.pickupNotes)}`}
                >
                  <svg viewBox="0 0 24 24" className="h-3 w-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 22s7-7.5 7-13a7 7 0 0 0-14 0c0 5.5 7 13 7 13Z"/><circle cx="12" cy="9" r="2.5"/></svg>
                  {tr(LOCATION_LABELS[listing.campusLocation])} · {listing.pickupZone === 'custom' ? listing.pickupNotes : tr(placeLabel(listing.pickupZone))}
                </span>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--m-soft)] px-2.5 py-1 text-xs font-medium text-[var(--m-ink)]"
                  title={tr(formatPostedDate(listing.createdAt))}
                >
                  <svg viewBox="0 0 24 24" className="h-3 w-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>{tr('Posted ')}{tr(formatRecency(listing.createdAt))}
                </span>
              </div>
              <div className="mt-3">
                <TrustCues listing={listing} />
              </div>

              <div className="mt-4 rounded-2xl border p-3" style={{ borderColor: 'var(--m-line)' }}>
                {!isOwnListing && !isSoldListing && (
                  <>
                    <p className="text-sm font-bold text-[var(--m-ink)]">{t('item.messageSeller')}</p>
                    <p className="my-2 rounded-xl bg-[var(--m-soft)] px-3 py-2.5 text-sm text-[var(--m-ink)]">{tr('Hi, is this still available?')}</p>
                  </>
                )}
                {primaryCta}
              </div>
              <div className="mt-5 grid grid-cols-1 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (!session) {
                      router.push(signInRedirect)
                      return
                    }
                    toggleFavorite(listing.id)
                  }}
                  className={`ui-btn-secondary ${
                    listingIsSaved
                      ? 'border-[var(--m-green)] bg-[var(--m-green-soft)] text-[var(--m-ink)]'
                      : ''
                  }`}
                >
                  {listingIsSaved ? `${t('item.save')} ♥` : `${t('item.save')} ♡`}
                </button>
                <button type="button" onClick={togglePriceWatch} className="ui-btn-secondary">
                  {watchingPrice ? tr('Watching price') : t('item.watchPrice')}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const shareUrl = `${window.location.origin}/item/${listing.id}`
                    const shareData = { title: listing.title, text: `${listing.title} — ${priceLabel} on Mason Market`, url: shareUrl }
                    if (navigator.share) {
                      try {
                        await navigator.share(shareData)
                      } catch {
                        // user cancelled the share sheet — no-op
                      }
                    } else {
                      await navigator.clipboard.writeText(shareUrl)
                      showToast('Link copied to clipboard', 'success')
                    }
                  }}
                  className="ui-btn-secondary"
                >{tr('Share')}</button>
              </div>
              {!isSoldListing && !isOwnListing && session ? (
                <div className="mt-2 flex gap-2">
                  <Link href={`/messages?listingId=${listing.id}`} className="flex-1 rounded-xl border border-[var(--m-green)]/40 py-2 text-center text-sm font-medium text-[var(--m-green)] hover:bg-[var(--m-green-soft)]">
                    {t('item.messageSeller')}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShowOfferModal(true)}
                    className="flex-1 rounded-xl border border-[var(--m-gold)]/60 py-2 text-center text-sm font-medium text-[var(--m-gold-text)] hover:bg-[var(--m-gold-soft)]"
                  >
                    {t('item.makeOffer')}
                  </button>
                </div>
              ) : null}

              <p className="mt-2 text-xs text-[var(--m-muted)]">
                {isSoldListing && !isOwnListing
                  ? tr('This listing is marked sold and no longer accepts buyer messages.')
                  : tr('Use messages for availability, meetup timing, and price discussion.')}
              </p>
              {actionError ? <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{tr(actionError)}</p> : null}
            </div>

            <div className="rounded-[var(--r-lg)] p-5 text-white relative overflow-hidden" style={{ background: 'var(--m-green)' }}>
              <p className="font-mono-label text-[10px] uppercase tracking-[0.16em] opacity-80">{isSublease ? tr('Location') : tr('Pickup zone')}</p>
              <p className="font-display text-display-xs font-black mt-0.5">{listing.pickupZone === 'custom' ? listing.pickupNotes : tr(placeLabel(listing.pickupZone))}</p>
              {listing.pickupZone !== 'custom' && <p className="text-[12px] opacity-90 mt-1">{listing.pickupNotes}</p>}
            </div>

            {isOwnListing ? (
              <div className="rounded-[var(--r-lg)] border bg-white p-6" style={{ borderColor: 'var(--m-line)' }}>
                <h2 className="text-base font-semibold text-[var(--m-ink)]">{tr('Seller controls')}</h2>
                <p className="mt-1 text-sm text-[var(--m-muted)]">{tr('Manage status, edit details, or remove this listing.')}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link href={`/my-listings/${listing.id}/edit`} className="ui-btn-secondary">{tr('Edit listing')}</Link>
                  {sellerStatusActions.map((action) => (
                    <button
                      key={action.nextStatus}
                      type="button"
                      onClick={() => handleStatusChange(action.nextStatus)}
                      disabled={actionBusy}
                      className="ui-btn-secondary disabled:opacity-60"
                    >
                      {tr(action.label)}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={actionBusy}
                    className="rounded-xl border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                  >{tr('Delete')}</button>
                </div>
                <p className="mt-3 text-xs text-[var(--m-muted)]">{tr('Tip: You can also manage all your listings from the My Listings page.')}</p>
              </div>
            ) : null}
          </div>
        </section>
      </div>

      {/* Below lg the price card sits under the whole description, so keep price and action in reach. */}
      <div
        className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] z-40 flex items-center gap-4 border-t bg-white px-4 py-3 sm:bottom-0 lg:hidden"
        style={{ borderColor: 'var(--m-line)' }}
      >
        <p className="font-display text-2xl font-black tabular-nums" style={{ color: 'var(--m-ink)' }}>{tr(priceLabel)}</p>
        <div className="flex-1">{primaryCta}</div>
      </div>

      {showOfferModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          onClick={() => { setShowOfferModal(false); setOfferFeedback('') }}
        >
          <div role="dialog" aria-modal="true" aria-label={tr('Make an offer')} className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-[var(--m-ink)]">{tr('Make an offer')}</h2>
            <p className="mt-1 text-sm text-[var(--m-muted)]">{tr('Listed at')}{' '}
              <span className="font-semibold text-[var(--m-green)]">{tr(priceLabel)}</span>{tr('. Enter your offer below.')}</p>
            <p className="mt-2 flex items-start gap-1.5 text-xs text-[var(--m-muted)]">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg>{tr('Meet on campus in a public spot, and check the item before paying.')}</p>
            <form onSubmit={handleMakeOffer} className="mt-4 space-y-4">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--m-muted)]">$</span>
                <input
                  type="number"
                  aria-label={tr('Your offer in dollars')}
                  min="1"
                  max="100000"
                  step="1"
                  value={offerAmount}
                  onChange={(e) => { setOfferAmount(e.target.value); setOfferFeedback('') }}
                  placeholder="0"
                  className={`ui-input pl-7 ${offerFeedback ? 'border-red-400 bg-red-50' : ''}`}
                  ref={offerInputRef}
                />
              </div>
              {offerFeedback ? <p className="text-xs text-red-600">{tr(offerFeedback)}</p> : null}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { setShowOfferModal(false); setOfferFeedback('') }}
                  className="ui-btn-secondary flex-1"
                >{tr('Cancel')}</button>
                <button type="submit" disabled={offerSending} className="ui-btn-primary flex-1">
                  {offerSending ? tr('Sending…') : tr('Send offer')}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  )
}
