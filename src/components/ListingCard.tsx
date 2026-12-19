'use client'

import { useLocale } from '@/lib/i18n/LocaleProvider'
import Image from 'next/image'
import Link from 'next/link'
import { Listing, CATEGORY_LABELS, CONDITION_LABELS, formatPrice, placeLabel } from '@/lib/types'
import { formatRecency } from '@/lib/time'
import { badgeToneByTrust, trustBadgeLabel } from '@/lib/trust'

interface ListingCardProps {
  listing: Listing
  isSaved?: boolean
  onToggleSave?: (listingId: string) => void
}

const FALLBACK_IMAGE = '/listings/no-photo.svg'
const HEART = 'M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1l8.8 8.9 8.8-8.9a5 5 0 0 0 0-7.1Z'

/** A row on phones (photo left, details right), a photo card from `sm` up. */
export function ListingCard({ listing, isSaved = false, onToggleSave }: ListingCardProps) {
  const { tr } = useLocale()
  const coverImage = listing.coverImageUrl || listing.imageUrls[0] || FALLBACK_IMAGE
  const isSold = listing.status === 'sold'
  const badge =
    listing.status === 'reserved' ? 'Reserved'
    : listing.listingKind === 'wanted' ? 'Wanted'
    : listing.isExpired ? 'Expired'
    : listing.isStale ? 'Refresh soon'
    : ''
  const seller = listing.sellerProfile
  const trustBadge = seller?.trustBadge
  const initials = (seller?.displayName || '').split(/\s+/).map((w) => w[0]?.toUpperCase() ?? '').slice(0, 2).join('')

  return (
    <article className="group relative flex gap-3.5 py-4 sm:block sm:py-0">
      <Link href={`/item/${listing.id}`} className="block shrink-0 self-start">
        <div className="relative aspect-square w-28 shrink-0 overflow-hidden rounded-xl bg-[var(--m-soft)] sm:w-full">
          <Image
            src={coverImage}
            alt={listing.title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            sizes="(max-width: 640px) 112px, (max-width: 1280px) 33vw, 25vw"
            unoptimized={coverImage.startsWith('data:')}
          />
          {isSold && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60">
              <span className="text-[13px] font-bold text-white">{tr('Sold')}</span>
            </div>
          )}
        </div>
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1 sm:pt-2.5">
        <Link href={`/item/${listing.id}`} className="flex flex-col gap-1">
          <h3 className="line-clamp-2 text-[16px] font-medium leading-snug text-[var(--m-ink)] sm:text-[15px]">{listing.title}</h3>
          <p className="truncate text-[13px] text-[var(--m-muted)]">
            {listing.pickupZone === 'custom' ? listing.pickupNotes : tr(placeLabel(listing.pickupZone))} · {tr(formatRecency(listing.createdAt))}
          </p>
          <p className="flex items-center gap-1.5 text-[17px] font-extrabold tabular-nums text-[var(--m-ink)]">
            {badge && <span className="rounded bg-[var(--m-green-soft)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--m-green)]">{tr(badge)}</span>}
            {tr(formatPrice(listing.price, listing.category))}
          </p>
        </Link>

        {/* Outside the item link so the avatar can link to the seller */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[var(--m-muted)]">
          <span className="rounded-full bg-[var(--m-soft)] px-2 py-0.5 text-[11px] font-semibold">
            {tr(listing.category === 'sublease' ? CATEGORY_LABELS.sublease : CONDITION_LABELS[listing.condition])}
          </span>
          {listing.favoriteCount > 0 && (
            <span className="flex items-center gap-1">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d={HEART} /></svg>
              {listing.favoriteCount}
            </span>
          )}
          {(listing.viewCount ?? 0) > 0 && (
            <span className="flex items-center gap-1">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" /><circle cx="12" cy="12" r="3" /></svg>
              {listing.viewCount}
            </span>
          )}
          <span className="ml-auto flex items-center gap-1.5">
            {(trustBadge === 'verified-gmu' || trustBadge === 'trusted-seller') && (
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badgeToneByTrust[trustBadge]}`}>{tr(trustBadgeLabel(trustBadge))}</span>
            )}
            {initials && (
              <Link href={`/seller/${listing.sellerId}`} title={seller?.displayName} aria-label={seller?.displayName} className="grid h-6 w-6 place-items-center rounded-full bg-[var(--m-ink)] text-[9px] font-bold text-white">
                {initials}
              </Link>
            )}
          </span>
        </div>
      </div>

      {onToggleSave && (
        <button
          type="button"
          onClick={() => onToggleSave(listing.id)}
          aria-label={isSaved ? tr('Unsave listing') : tr('Save listing')}
          aria-pressed={isSaved}
          className={`absolute left-[68px] top-4 grid h-11 w-11 place-items-center rounded-full transition-transform active:scale-95 sm:left-auto sm:right-2 sm:top-2 ${isSaved ? 'text-[var(--m-green)]' : 'text-[var(--m-ink)]'}`}
        >
          <span className="grid h-8 w-8 place-items-center rounded-full bg-white/90">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[18px] w-[18px]" fill={isSaved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8"><path d={HEART} /></svg>
          </span>
        </button>
      )}
    </article>
  )
}
