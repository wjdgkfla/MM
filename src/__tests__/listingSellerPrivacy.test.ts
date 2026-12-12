import { NextRequest } from 'next/server'
import { GET } from '@/app/api/listings/[id]/route'
import { listingsFindById, usersFindById } from '@/lib/data/supabaseDataAccess'

jest.mock('@/lib/auth/session', () => ({
  getSessionFromRequest: jest.fn().mockResolvedValue(null),
}))

jest.mock('@/lib/uploadValidation', () => ({
  deleteListingStorageObjects: jest.fn(),
}))

jest.mock('@/lib/data/supabaseDataAccess', () => ({
  listingsFindById: jest.fn(),
  listingsCountBySellerId: jest.fn().mockResolvedValue(1),
  listingsIncrementViewCount: jest.fn(),
  usersFindById: jest.fn(),
  usersReputationSummary: jest.fn().mockResolvedValue(null),
}))

describe('GET /api/listings/[id] seller privacy', () => {
  it('returns only the seller fields the trust card shows', async () => {
    jest.mocked(listingsFindById).mockResolvedValue({
      id: 'l1',
      sellerId: 'u1',
      moderationState: 'visible',
    } as unknown as Awaited<ReturnType<typeof listingsFindById>>)
    const publicFields = {
      displayName: 'Sam',
      gmuEmailVerified: true,
      homeCampus: 'fairfax' as const,
      joinedAt: '2026-01-01T00:00:00.000Z',
      lastActiveAt: '2026-01-02T00:00:00.000Z',
      trustBadge: 'new-seller' as const,
      isStudentSeller: true,
    }
    jest.mocked(usersFindById).mockResolvedValue({
      ...publicFields,
      id: 'u1',
      gmuEmail: 'sam@gmu.edu',
      role: 'admin',
      accountState: 'active',
      marketingEmailOptIn: true,
      sessionVersion: 3,
    } as unknown as Awaited<ReturnType<typeof usersFindById>>)

    const res = await GET(new NextRequest('http://localhost/api/listings/l1'), {
      params: Promise.resolve({ id: 'l1' }),
    })

    expect((await res.json()).seller).toEqual(publicFields)
  })
})
