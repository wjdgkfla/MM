/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'

const offer = { id: 'o1', type: 'offer', offer_status: 'pending', from_user_id: 'buyer', to_user_id: 'seller', listing_id: 'l1' }
const accept = jest.fn()
const blocked = jest.fn()

jest.mock('@/lib/auth/session', () => ({ getSessionFromRequest: async () => ({ userId: 'seller' }) }))
jest.mock('@/lib/supabase/server', () => ({
  getSupabaseAdmin: () => ({ from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: offer }) }) }) }) }),
}))
jest.mock('@/lib/data/supabaseDataAccess', () => ({
  usersFindById: async () => ({ accountState: 'active' }),
  listingsFindById: async () => ({ status: 'available', moderationState: 'visible' }),
  blocksIsBlocked: (...args: unknown[]) => blocked(...args),
  transactionsAcceptOffer: (...args: unknown[]) => accept(...args),
}))

import { PATCH } from '@/app/api/messages/[id]/route'

test('a blocked pair cannot turn an offer into a sale', async () => {
  blocked.mockResolvedValue(true)
  const res = await PATCH(
    new NextRequest('http://localhost/api/messages/o1', { method: 'PATCH', body: JSON.stringify({ offerStatus: 'accepted' }) }),
    { params: Promise.resolve({ id: 'o1' }) }
  )
  expect(res.status).toBe(403)
  expect(accept).not.toHaveBeenCalled()
})
