import { notificationsCreate } from '@/lib/data/supabaseDataAccess'
import { sendPushToUser } from '@/lib/pushNotification'
import { Transaction } from '@/lib/types'

async function notify(userId: string, title: string, body: string, link: string) {
  // Non-fatal: the sale step already happened.
  await notificationsCreate({ userId, type: 'offer-update', title, body, link }).catch((err) =>
    console.error('sale notification error:', err)
  )
  await sendPushToUser(userId, { title, body, url: link })
}

const otherParty = (t: Transaction, userId: string) => (t.buyerId === userId ? t.sellerId : t.buyerId)

/** After a confirmation: ask the other side to confirm, or ask both to rate. */
export async function notifyCompletion(t: Transaction, actorUserId: string) {
  if (t.status === 'completed') {
    await Promise.all(
      [t.buyerId, t.sellerId].map((userId) =>
        notify(userId, 'Rate your trade', 'The exchange is complete. How did it go?', `/item/${t.listingId}`)
      )
    )
    return
  }
  const userId = otherParty(t, actorUserId)
  await notify(
    userId,
    'Confirm your exchange',
    'The other person marked the exchange complete. Confirm it on your side.',
    `/messages?listingId=${t.listingId}&peerId=${actorUserId}`
  )
}

export async function notifyCancelled(t: Transaction, actorUserId: string) {
  await notify(
    otherParty(t, actorUserId),
    'Sale cancelled',
    'The other person cancelled the pending sale.',
    `/messages?listingId=${t.listingId}&peerId=${actorUserId}`
  )
}
