// Every filter a saved search stores, so reopening it runs the same search.
export const SAVED_SEARCH_KEYS = [
  'category', 'campusLocation', 'pickupZone', 'condition', 'status', 'listingKind',
  'minPrice', 'maxPrice', 'freeOnly', 'courseTag', 'sort',
] as const

export function savedSearchUrl(search: { query?: string; filters?: Record<string, unknown> }): string {
  const params = new URLSearchParams()
  if (search.query) params.set('search', search.query)
  for (const key of SAVED_SEARCH_KEYS) {
    const value = search.filters?.[key]
    if (value) params.set(key, String(value))
  }
  return `/?${params.toString()}`
}
