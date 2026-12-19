import { pickConversationKey } from '@/lib/pickConversation'

const inbox = [
  { key: 'other-item', listingId: 'b', unreadCount: 3 },
  { key: 'read', listingId: 'a', unreadCount: 0 },
  { key: 'unread', listingId: 'a', unreadCount: 1 },
]

test('opens only threads about the linked listing, unread first', () => {
  expect(pickConversationKey(inbox, 'a')).toBe('unread')
  expect(pickConversationKey(inbox.slice(0, 2), 'a')).toBe('read')
  expect(pickConversationKey(inbox, 'missing')).toBeNull()
})
