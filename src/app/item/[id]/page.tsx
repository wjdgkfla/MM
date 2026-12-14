import type { Metadata } from 'next'
import { listingsFindById, usersFindById } from '@/lib/data/supabaseDataAccess'
import { formatPrice } from '@/lib/types'
import { LOCATION_LABELS } from '@/lib/types'
import ItemPageClient from './ItemPageClient'

const FALLBACK_IMAGE = '/listings/no-photo.svg'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const listing = await listingsFindById(id)

  const seller = listing ? await usersFindById(listing.sellerId) : undefined

  if (!listing || listing.moderationState === 'hidden' || seller?.accountState === 'suspended') {
    return { title: 'Listing not found | Mason Market' }
  }

  const campus = LOCATION_LABELS[listing.campusLocation] ?? 'GMU'
  const title = `${listing.title} — ${formatPrice(listing.price, listing.category)} | Mason Market`
  const description = `${campus} · ${listing.condition} condition · Mason Market, the trusted GMU student marketplace.`
  const image = listing.coverImageUrl || listing.imageUrls[0] || FALLBACK_IMAGE

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      images: [{ url: image }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  }
}

export default function ItemPage() {
  return <ItemPageClient />
}
