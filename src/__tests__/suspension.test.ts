import { NextRequest } from 'next/server'
import { encodeSession, getSessionFromRequest } from '@/lib/auth/session'
import { AUTH_COOKIE_NAME } from '@/lib/auth/constants'
import { GET } from '@/app/api/listings/[id]/route'
import {
  listingsCountByCategory,
  listingsFindByIds,
  listingsFindMany,
} from '@/lib/data/supabaseDataAccess'
import { getSupabaseAdmin } from '@/lib/supabase/server'

jest.mock('@/lib/supabase/server', () => ({
  getSupabaseAdmin: jest.fn(),
  isSupabaseConfigured: () => true,
}))

// A stand-in query builder: every chained call is recorded, and awaiting it
// yields that table's rows.
const calls: unknown[][] = []
let tables: Record<string, unknown[]> = {}

function builder(table: string) {
  const chain: unknown = new Proxy(
    {},
    {
      get(_target, method: string) {
        if (method === 'then') {
          return (resolve: (v: unknown) => void) => {
            const rows = tables[table] ?? []
            resolve({ data: calls.some((c) => c[0] === table && c[1] === 'single') ? rows[0] : rows, error: null })
          }
        }
        return (...args: unknown[]) => {
          calls.push([table, method, ...args])
          return chain
        }
      },
    }
  )
  return chain
}

const suspendedUser = { id: 'bad', role: 'student', account_state: 'suspended', session_version: 0 }

beforeEach(() => {
  calls.length = 0
  tables = { users: [suspendedUser], listings: [] }
  jest.mocked(getSupabaseAdmin).mockReturnValue({ from: builder, rpc: async () => ({ error: null }) } as never)
})

const excludesSuspended = () =>
  calls.some((c) => c[0] === 'listings' && c[1] === 'not' && c[2] === 'seller_id' && c[4] === '(bad)')

describe('suspended accounts', () => {
  it('are treated as signed out, even with a valid cookie', async () => {
    const cookie = encodeSession({
      userId: 'bad',
      role: 'student',
      email: 'a@gmu.edu',
      displayName: 'A',
      gmuVerified: true,
      issuedAt: new Date().toISOString(),
      sessionVersion: 0,
    })
    const request = new NextRequest('http://localhost/api/x', { headers: { cookie: `${AUTH_COOKIE_NAME}=${cookie}` } })

    expect(await getSessionFromRequest(request)).toBeNull()
  })

  it('have their listings left out of browse, saved items and category counts', async () => {
    await listingsFindMany({})
    expect(excludesSuspended()).toBe(true)

    calls.length = 0
    await listingsFindByIds(['l1'])
    expect(excludesSuspended()).toBe(true)

    calls.length = 0
    await listingsCountByCategory()
    expect(excludesSuspended()).toBe(true)
  })

  it('have their listing pages return 404', async () => {
    tables.listings = [{ id: 'l1', seller_id: 'bad', moderation_state: 'visible' }]

    const res = await GET(new NextRequest('http://localhost/api/listings/l1'), {
      params: Promise.resolve({ id: 'l1' }),
    })

    expect(res.status).toBe(404)
  })
})

describe('expired listings', () => {
  const excludesExpired = () =>
    calls.some((c) => c[0] === 'listings' && c[1] === 'or' && String(c[2]).startsWith('expires_at.is.null,expires_at.gt.'))

  it('are left out of browse and category counts', async () => {
    await listingsFindMany({})
    expect(excludesExpired()).toBe(true)

    calls.length = 0
    await listingsCountByCategory()
    expect(excludesExpired()).toBe(true)
  })

  it('still appear when browsing sold items', async () => {
    await listingsFindMany({ status: 'sold' })
    expect(excludesExpired()).toBe(false)
  })
})
