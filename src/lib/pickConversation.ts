// Which thread a /messages?listingId=… link should open. Never a thread about
// another listing; prefer the named peer, then something unread (sellers can have many).
export function pickConversationKey(
  conversations: { key: string; listingId: string; peerId?: string; unreadCount?: number }[],
  listingId: string,
  peerId?: string | null
): string | null {
  const matches = conversations.filter((c) => c.listingId === listingId)
  const named = peerId ? matches.find((c) => c.peerId === peerId) : undefined
  return (named || matches.find((c) => c.unreadCount) || matches[0])?.key ?? null
}
