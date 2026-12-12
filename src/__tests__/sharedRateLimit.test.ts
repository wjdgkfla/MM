const rpc = jest.fn()
jest.mock('@/lib/supabase/server', () => ({
  isSupabaseConfigured: () => true,
  getSupabaseAdmin: () => ({ rpc }),
}))

import { checkSharedRateLimit } from '@/lib/rateLimit'

const config = { limit: 2, windowSecs: 60 }
const resetAt = new Date(Date.now() + 60000).toISOString()

test('blocks once the shared count passes the limit', async () => {
  rpc.mockResolvedValue({ data: [{ hits: 3, reset_at: resetAt }], error: null })
  expect((await checkSharedRateLimit('a', config)).allowed).toBe(false)
})

test('falls back to the in-memory limiter if the database call fails', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {})
  rpc.mockResolvedValue({ data: null, error: { message: 'missing function' } })
  expect((await checkSharedRateLimit('b', config)).allowed).toBe(true)
  expect((await checkSharedRateLimit('b', config)).allowed).toBe(true)
  expect((await checkSharedRateLimit('b', config)).allowed).toBe(false)
})
