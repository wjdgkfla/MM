import type { PublicSeller, User } from '@/lib/types'

// Allowlist: anything sent to a browser about another user goes through here, never
// the whole record (email, role, account state). Add a field only if anyone may read it.
export function toPublicSeller(user: User): PublicSeller {
  const { displayName, gmuEmailVerified, homeCampus, joinedAt, lastActiveAt, trustBadge, isStudentSeller } = user
  return { displayName, gmuEmailVerified, homeCampus, joinedAt, lastActiveAt, trustBadge, isStudentSeller }
}
