import { NextRequest } from 'next/server'
import { PATCH } from '@/app/api/transactions/[id]/route'
import { getSessionFromRequest } from '@/lib/auth/session'
import {
  transactionsCancelMeetup,
  transactionsConfirmMeetup,
  transactionsFindById,
} from '@/lib/data/supabaseDataAccess'

jest.mock('@/lib/auth/session', () => ({
  getSessionFromRequest: jest.fn(),
}))

jest.mock('@/lib/data/supabaseDataAccess', () => ({
  transactionsFindById: jest.fn(),
  transactionsProposeMeetup: jest.fn(),
  transactionsConfirmMeetup: jest.fn(),
  transactionsCancelMeetup: jest.fn(),
  transactionsConfirmCompletion: jest.fn(),
}))

const mockSession = jest.mocked(getSessionFromRequest)
const mockFind = jest.mocked(transactionsFindById)
const mockConfirmMeetup = jest.mocked(transactionsConfirmMeetup)
const mockCancelMeetup = jest.mocked(transactionsCancelMeetup)

function patch(action: string) {
  return PATCH(
    new NextRequest('http://localhost/api/transactions/t1', {
      method: 'PATCH',
      body: JSON.stringify({ action, meetupZone: 'johnson-center', meetupTime: '2030-01-01T12:00:00Z' }),
    }),
    { params: Promise.resolve({ id: 't1' }) }
  )
}

function transaction(status: string) {
  return {
    id: 't1',
    buyerId: 'buyer',
    sellerId: 'seller',
    status,
    meetupZone: 'johnson-center',
    meetupTime: '2030-01-01T12:00:00Z',
  } as unknown as Awaited<ReturnType<typeof transactionsFindById>>
}

describe('PATCH /api/transactions/[id] meetup actions on finished transactions', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockSession.mockResolvedValue({ userId: 'buyer' } as never)
  })

  test.each(['completed', 'cancelled'])('cancel-meetup is rejected when %s', async (status) => {
    mockFind.mockResolvedValue(transaction(status))

    const response = await patch('cancel-meetup')

    expect(response.status).toBe(409)
    expect(mockCancelMeetup).not.toHaveBeenCalled()
  })

  test.each(['completed', 'cancelled'])('confirm-meetup is rejected when %s', async (status) => {
    mockFind.mockResolvedValue(transaction(status))

    const response = await patch('confirm-meetup')

    expect(response.status).toBe(409)
    expect(mockConfirmMeetup).not.toHaveBeenCalled()
  })
})

describe('PATCH /api/transactions/[id] meetup confirmation', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockSession.mockResolvedValue({ userId: 'buyer' } as never)
    mockConfirmMeetup.mockResolvedValue(transaction('meetup_scheduled')!)
  })

  const proposedBy = (userId: string) =>
    mockFind.mockResolvedValue({ ...transaction('reserved')!, meetupProposedBy: userId })

  test('the person who proposed the time cannot confirm it', async () => {
    proposedBy('buyer')
    expect((await patch('confirm-meetup')).status).toBe(409)
    expect(mockConfirmMeetup).not.toHaveBeenCalled()
  })

  test('a meetup that changed after it was shown is not confirmed', async () => {
    proposedBy('seller')
    mockConfirmMeetup.mockResolvedValue(null)
    expect((await patch('confirm-meetup')).status).toBe(409)
    expect(mockConfirmMeetup).toHaveBeenCalledWith('t1', 'johnson-center', '2030-01-01T12:00:00Z')
  })

  test('the other person can', async () => {
    proposedBy('seller')
    expect((await patch('confirm-meetup')).status).toBe(200)
  })
})

