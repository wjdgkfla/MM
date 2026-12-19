'use client'

import { PublicSeller } from '@/lib/types'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import { formatPostedDate, formatRecency } from '@/lib/time'
import { LOCATION_LABELS } from '@/lib/types'
import { badgeToneByTrust, reputationLabel, ReputationStats } from '@/lib/trust'

interface SellerTrustCardProps {
  seller: PublicSeller | null
  sellerListingCount?: number
  reputation?: ReputationStats
}

const EMPTY_REPUTATION: ReputationStats = {
  completedTransactionCount: 0,
  reviewCount: 0,
  positiveReviewPercentage: 0,
}

export function SellerTrustCard({ seller, sellerListingCount = 0, reputation = EMPTY_REPUTATION }: SellerTrustCardProps) {
  const { t, tr } = useLocale()
  if (!seller) {
    return (
      <section className="rounded-[var(--r-lg)] border border-[var(--m-line)] bg-white p-5 sm:p-6">
        <p className="text-sm text-[var(--m-muted)]">{t('seller.unavailable')}</p>
      </section>
    )
  }

  return (
    <section className="rounded-2xl border border-[var(--m-line)] bg-white p-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-semibold text-[var(--m-ink)]">{seller.displayName}</p>
          <p className="text-sm text-[var(--m-muted)]">
            {seller.gmuEmailVerified ? t('seller.verified') : t('seller.pending')} • {tr(LOCATION_LABELS[seller.homeCampus])}
          </p>
          <p className="mt-1 text-xs text-[var(--m-muted)]">{t('seller.joined')} {tr(formatPostedDate(seller.joinedAt))}</p>
          <p className="mt-1 text-xs text-[var(--m-muted)]">{t('seller.active')} {tr(formatRecency(seller.lastActiveAt))}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badgeToneByTrust[seller.trustBadge]}`}>
          {t(`trust.${seller.trustBadge}`)}
        </span>
      </div>

      {reputation.reviewCount > 0 && reputation.positiveReviewPercentage < 50 && (
        <p className="mb-3 rounded-lg px-3 py-2 text-xs font-medium" style={{ background: 'var(--m-gold-soft)', color: 'var(--m-gold-text)' }}>
          {t('seller.lowRating')}
        </p>
      )}

      <p className="mt-3 text-sm font-medium text-[var(--m-ink)]">{reputationLabel(reputation, t)}</p>

      <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
        <div className="rounded-xl bg-[var(--m-soft)] p-3 text-center">
          <p className="font-semibold text-[var(--m-ink)]">{seller.gmuEmailVerified ? t('seller.yes') : t('seller.no')}</p>
          <p className="text-xs text-[var(--m-muted)]">{t('seller.campusVerified')}</p>
        </div>
        <div className="rounded-xl bg-[var(--m-soft)] p-3 text-center">
          <p className="font-semibold text-[var(--m-ink)]">{sellerListingCount}</p>
          <p className="text-xs text-[var(--m-muted)]">{t('seller.listings')}</p>
        </div>
        <div className="rounded-xl bg-[var(--m-soft)] p-3 text-center">
          <p className="font-semibold text-[var(--m-ink)]">{seller.isStudentSeller ? t('seller.student') : t('seller.community')}</p>
          <p className="text-xs text-[var(--m-muted)]">{t('seller.type')}</p>
        </div>
      </div>
    </section>
  )
}
