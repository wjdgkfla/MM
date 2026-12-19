/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'

const listing = { id: 'l1', sellerId: 'seller', status: 'reserved' }
const txn = { id: 't1', listingId: 'l1', buyerId: 'buyer', sellerId: 'seller', status: 'reserved' }
const find = jest.fn()
const confirm = jest.fn()
const cancel = jest.fn()
const cancelOpen = jest.fn()
const notify = jest.fn()

jest.mock('@/lib/auth/session', () => ({ getSessionFromRequest: async () => ({ userId: 'seller' }) }))
jest.mock('@/lib/pushNotification', () => ({ sendPushToUser: jest.fn() }))
jest.mock('@/lib/data/supabaseDataAccess', () => ({
  listingsFindById: async () => listing,
  listingsUpdateStatus: async () => listing,
  usersFindById: async () => ({ accountState: 'active' }),
  notificationsCreate: async (input: unknown) => notify(input),
  transactionsFindById: (id: string) => find(id),
  transactionsConfirmCompletion: () => confirm(),
  transactionsCancel: () => cancel(),
  transactionsCancelOpenForListing: (id: string) => cancelOpen(id),
}))

import { PATCH as patchTransaction } from '@/app/api/transactions/[id]/route'
import { PATCH as patchListing } from '@/app/api/listings/[id]/route'

const request = (body: unknown) =>
  new NextRequest('http://localhost/x', { method: 'PATCH', body: JSON.stringify(body) })
const act = (action: string) => patchTransaction(request({ action }), { params: Promise.resolve({ id: 't1' }) })
const setStatus = (status: string) => patchListing(request({ status }), { params: Promise.resolve({ id: 'l1' }) })
const notified = () => notify.mock.calls.map(([n]) => [n.userId, n.title])

beforeEach(() => {
  jest.clearAllMocks()
  find.mockResolvedValue(txn)
  cancelOpen.mockResolvedValue([txn])
})

test('a first confirmation asks the other side to confirm', async () => {
  confirm.mockResolvedValue({ ...txn, sellerConfirmedAt: 'now' })
  await act('confirm-completion')
  expect(notified()).toEqual([['buyer', 'Confirm your exchange']])
})

test('completion asks both sides to rate', async () => {
  confirm.mockResolvedValue({ ...txn, status: 'completed' })
  const res = await act('confirm-completion')
  expect((await res.json()).canReview).toBe(true)
  expect(notified()).toEqual([['buyer', 'Rate your trade'], ['seller', 'Rate your trade']])
})

test('confirming twice does not notify again', async () => {
  find.mockResolvedValue({ ...txn, sellerConfirmedAt: 'earlier' })
  confirm.mockResolvedValue({ ...txn, sellerConfirmedAt: 'earlier' })
  await act('confirm-completion')
  expect(notify).not.toHaveBeenCalled()
})

test('cancel tells the other side, and is refused once completed', async () => {
  cancel.mockResolvedValue({ ...txn, status: 'cancelled' })
  expect((await act('cancel')).status).toBe(200)
  expect(notified()).toEqual([['buyer', 'Sale cancelled']])

  cancel.mockClear()
  find.mockResolvedValue({ ...txn, status: 'completed' })
  expect((await act('cancel')).status).toBe(409)
  expect(cancel).not.toHaveBeenCalled()
})

test('relisting a reserved item cancels the pending sale; marking it sold does not', async () => {
  await setStatus('sold')
  expect(cancelOpen).not.toHaveBeenCalled()
  await setStatus('available')
  expect(cancelOpen).toHaveBeenCalledWith('l1')
  expect(notified()).toEqual([['buyer', 'Sale cancelled']])
})
