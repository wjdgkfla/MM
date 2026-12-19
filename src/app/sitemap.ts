import type { MetadataRoute } from 'next'
import { listingsFindMany } from '@/lib/data/supabaseDataAccess'

// Built per request: CI has no real database to read at build time.
export const dynamic = 'force-dynamic'

const BASE = 'https://masonmarket-seven.vercel.app'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ['/', '/terms', '/privacy'].map((path) => ({ url: BASE + path }))
  // ponytail: newest 1000 listings; split into several sitemaps past that.
  const listings = await listingsFindMany({ pageSize: 1000 })
    .then((result) => result.listings)
    .catch(() => [])
  return [...pages, ...listings.map((l) => ({ url: `${BASE}/item/${l.id}`, lastModified: l.updatedAt }))]
}
