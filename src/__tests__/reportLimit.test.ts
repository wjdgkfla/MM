/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'

const create = jest.fn()

jest.mock('@/lib/auth/session', () => ({ getSessionFromRequest: async () => ({ userId: 'me' }) }))
jest.mock('@/lib/auth/admin', () => ({ requireActiveAdmin: jest.fn() }))
jest.mock('@/lib/data/supabaseDataAccess', () => ({
  usersFindById: async () => ({ accountState: 'active' }),
  reportsHasOpenUserReport: async () => true,
  reportsCreate: (...args: unknown[]) => create(...args),
}))

import { POST } from '@/app/api/reports/route'

test('one open report per reported user', async () => {
  const res = await POST(
    new NextRequest('http://localhost/api/reports', {
      method: 'POST',
      body: JSON.stringify({ reportedUserId: 'them', reason: 'spam' }),
    })
  )
  expect(res.status).toBe(409)
  expect(create).not.toHaveBeenCalled()
})
