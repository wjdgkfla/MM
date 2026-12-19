import { savedSearchUrl } from '@/lib/savedSearchUrl'

test('a reopened saved search keeps its price, condition and sort', () => {
  const url = savedSearchUrl({
    query: 'calc book',
    filters: { category: null, maxPrice: '40', condition: 'good', freeOnly: false, sort: 'price-asc' },
  })
  expect(Object.fromEntries(new URL(url, 'http://x').searchParams)).toEqual({
    search: 'calc book', maxPrice: '40', condition: 'good', sort: 'price-asc',
  })
})
