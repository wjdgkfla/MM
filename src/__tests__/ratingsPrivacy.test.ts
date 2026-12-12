import { NextRequest } from 'next/server'
import { GET } from '@/app/api/ratings/route'
import { ratingsFindByRevieweeId } from '@/lib/data/supabaseDataAccess'

jest.mock('@/lib/auth/session', () => ({
  getSessionFromRequest: jest.fn(),
}))

jest.mock('@/lib/data/supabaseDataAccess', () => ({
  ratingsFindByRevieweeId: jest.fn(),
}))

describe('GET /api/ratings privacy', () => {
  it('returns only score and tags, not who traded what', async () => {
    jest.mocked(ratingsFindByRevieweeId).mockResolvedValue([
      {
        id: 'r1',
        sellerId: 'seller',
        buyerId: 'buyer',
        listingId: 'l1',
        transactionId: 't1',
        reviewerId: 'buyer',
        revieweeId: 'seller',
        score: 1,
        tags: ['safe-meetup'],
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ])

    const res = await GET(new NextRequest('http://localhost/api/ratings?sellerId=seller'))

    expect(await res.json()).toEqual([{ score: 1, tags: ['safe-meetup'] }])
  })
})
