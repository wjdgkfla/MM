import { NextRequest } from 'next/server'

const getUser = jest.fn()
const deleteUser = jest.fn()
jest.mock('@/lib/supabase/server', () => ({
  getSupabaseAdmin: () => ({ auth: { getUser, admin: { deleteUser } } }),
}))
jest.mock('@/lib/auth/session', () => ({
  getSessionFromRequest: jest.fn().mockResolvedValue({ userId: 'u1', email: 'me@gmu.edu' }),
  clearSessionCookie: jest.fn(),
}))
jest.mock('@/lib/data/supabaseDataAccess', () => ({ usersDeleteAccount: jest.fn() }))

import { DELETE } from '@/app/api/profile/route'
import { usersDeleteAccount } from '@/lib/data/supabaseDataAccess'

const call = () =>
  DELETE(new NextRequest('http://x/api/profile', { method: 'DELETE', body: JSON.stringify({ accessToken: 't' }) }))

beforeEach(() => {
  jest.clearAllMocks()
  deleteUser.mockResolvedValue({ error: null })
})

test('refuses without a fresh token for this account', async () => {
  getUser.mockResolvedValue({ data: { user: { id: 'u2', email: 'someone@gmu.edu' } } })
  expect((await call()).status).toBe(403)
  expect(usersDeleteAccount).not.toHaveBeenCalled()
})

test('deletes the signed-in account and its login', async () => {
  getUser.mockResolvedValue({ data: { user: { id: 'u1', email: 'ME@gmu.edu' } } })
  expect((await call()).status).toBe(200)
  expect(usersDeleteAccount).toHaveBeenCalledWith('u1')
  expect(deleteUser).toHaveBeenCalledWith('u1')
})
