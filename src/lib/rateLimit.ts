/**
 * Rate limiter. Writes are counted in the database so all server instances share
 * one total; reads stay in memory to avoid a query on every page load.
 */
import { getSupabaseAdmin, isSupabaseConfigured } from '@/lib/supabase/server'

interface RateLimitEntry {
  count: number
  resetAt: number
}

const store = new Map<string, RateLimitEntry>()

// Clean up expired entries every 5 minutes. unref() so this interval alone
// never keeps the Node process alive — it still runs normally in a live
// server, but no longer blocks `jest` (or any script) from exiting cleanly
// just because this module was imported.
if (typeof setInterval !== 'undefined') {
  const cleanupInterval = setInterval(() => {
    const now = Date.now()
    store.forEach((entry, key) => {
      if (entry.resetAt < now) store.delete(key)
    })
  }, 5 * 60 * 1000)
  cleanupInterval.unref?.()
}

export interface RateLimitConfig {
  /** Max requests allowed in the window */
  limit: number
  /** Window duration in seconds */
  windowSecs: number
}

export function checkRateLimit(
  key: string,
  config: RateLimitConfig
): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now()
  const windowMs = config.windowSecs * 1000

  const existing = store.get(key)

  if (!existing || existing.resetAt < now) {
    // New window
    const entry: RateLimitEntry = { count: 1, resetAt: now + windowMs }
    store.set(key, entry)
    return { allowed: true, remaining: config.limit - 1, resetAt: entry.resetAt }
  }

  existing.count++
  const allowed = existing.count <= config.limit
  return {
    allowed,
    remaining: Math.max(0, config.limit - existing.count),
    resetAt: existing.resetAt,
  }
}

export async function checkSharedRateLimit(key: string, config: RateLimitConfig) {
  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabaseAdmin()
      .rpc('rate_limit_hit', { p_key: key, p_window_secs: config.windowSecs })
    const row = Array.isArray(data) ? data[0] : null
    if (!error && row) {
      return {
        allowed: row.hits <= config.limit,
        remaining: Math.max(0, config.limit - row.hits),
        resetAt: Date.parse(row.reset_at),
      }
    }
    // Database unreachable or migration not applied yet: still limit per instance.
    console.error('Shared rate limit unavailable:', error?.message)
  }
  return checkRateLimit(key, config)
}

/**
 * Bucket a request's path down to its route class (/api/<resource>) for
 * rate-limit keying. Dynamic id segments (/api/listings/{id}, /api/messages/{id}, ...)
 * are deliberately dropped — keying on them lets a client bypass the limit
 * entirely by rotating through different ids. Auth routes are the one
 * exception: each auth endpoint gets its own exact-path bucket since they're
 * already a short, fixed list (sign-in, sign-up, ...).
 */
// /api/listings/{id}/messages is an alternate message-send endpoint that
// shares messagesCreate with /api/messages — both must share one rate-limit
// class and one combined bucket, or a client can send at 2x the intended
// rate by alternating endpoints.
export function isMessageRoute(pathname: string): boolean {
  return pathname.startsWith('/api/messages') || /^\/api\/listings\/[^/]+\/messages\/?$/.test(pathname)
}

export function rateLimitKey(ip: string, pathname: string): string {
  const isAuth = pathname.startsWith('/api/auth/')
  const routeClass = isAuth
    ? pathname
    : isMessageRoute(pathname)
    ? '/api/messages'
    : pathname.split('/').slice(0, 3).join('/')
  return `${ip}:${routeClass}`
}

/** Rate limit configs per route group */
export const RATE_LIMITS = {
  auth:    { limit: 5,  windowSecs: 60 },  // 5/min — brute force protection
  upload:  { limit: 6,  windowSecs: 60 },  // 6 uploads/min (max 4 files each)
  message: { limit: 15, windowSecs: 60 },  // 15 message sends/min
  messageRead: { limit: 180, windowSecs: 60 }, // inbox/thread polling + read receipts
  write:   { limit: 30, windowSecs: 60 },  // 30 writes/min (listings, favorites, reports)
  read:    { limit: 120, windowSecs: 60 }, // 120 reads/min
} as const
