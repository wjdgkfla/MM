import { redirect } from 'next/navigation'
import HomeFeed from '@/components/HomeFeed'
import { Landing } from '@/components/Landing'
import { getServerSession } from '@/lib/auth/session'

const FEED_PARAMS = ['search', 'category', 'campusLocation', 'listingKind', 'pickupZone', 'condition', 'sort', 'status', 'minPrice', 'maxPrice', 'freeOnly', 'courseTag']

export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  if (await getServerSession()) return <HomeFeed />

  // Links like '/?category=textbooks' go to the listings. Tracking params
  // (fbclid, utm_*) still show the landing page.
  const params = await searchParams
  if (FEED_PARAMS.some((key) => key in params)) redirect(`/browse?${new URLSearchParams(params)}`)
  return <Landing />
}
