import { createHmac, timingSafeEqual } from 'crypto'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { AUTH_COOKIE_NAME } from '@/lib/auth/constants'
import { AuthSession } from '@/lib/auth/types'
import { UserRole } from '@/lib/types'
import { usersFindById } from '@/lib/data/supabaseDataAccess'

// SESSION_SECRET must be set in production.
// Generate with: openssl rand -hex 32
function getSecret(): string {
  const secret = process.env.SESSION_SECRET
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      // Hard fail in production — unsafe to run without a real secret
      throw new Error(
        'FATAL: SESSION_SECRET env var is required in production. ' +
        'Generate with: openssl rand -hex 32'
      )
    }
    // Dev warning — doesn't block local development
    console.warn(
      '[Mason Market] WARNING: SESSION_SECRET is not set. ' +
      'Using insecure dev default. This is a security risk if deployed.'
    )
    return 'dev-secret-change-me-in-production'
  }
  if (secret.length < 32) {
    console.warn('[Mason Market] WARNING: SESSION_SECRET is too short. Use at least 32 characters.')
  }
  return secret
}

function sign(payload: string): string {
  return createHmac('sha256', getSecret()).update(payload).digest('base64url')
}

export function encodeSession(session: AuthSession): string {
  const payload = Buffer.from(JSON.stringify(session), 'utf8').toString('base64url')
  const sig = sign(payload)
  return `${payload}.${sig}`
}

const SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000 // 30 days

export function decodeSession(raw: string | undefined): AuthSession | null {
  if (!raw) return null

  try {
    const dotIndex = raw.lastIndexOf('.')
    if (dotIndex === -1) return null // no signature — reject legacy unsigned cookies

    const payload = raw.slice(0, dotIndex)
    const sig = raw.slice(dotIndex + 1)

    // Verify HMAC signature using timing-safe comparison
    const expectedSig = sign(payload)
    const sigBuf = Buffer.from(sig, 'base64url')
    const expectedBuf = Buffer.from(expectedSig, 'base64url')
    if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
      return null // tampered cookie
    }

    const decoded = Buffer.from(payload, 'base64url').toString('utf8')
    const parsed = JSON.parse(decoded)

    const role: UserRole = parsed?.role === 'admin' ? 'admin' : 'student'

    if (
      typeof parsed?.userId === 'string' &&
      typeof parsed?.email === 'string' &&
      typeof parsed?.displayName === 'string' &&
      typeof parsed?.gmuVerified === 'boolean' &&
      typeof parsed?.issuedAt === 'string'
    ) {
      const issuedAt = new Date(parsed.issuedAt).getTime()
      if (isNaN(issuedAt) || Date.now() - issuedAt > SESSION_MAX_AGE_MS) return null

      return {
        userId: parsed.userId,
        role,
        email: parsed.email,
        displayName: parsed.displayName,
        gmuVerified: parsed.gmuVerified,
        issuedAt: parsed.issuedAt,
        // Cookies issued before session_version existed have no claim — treat
        // as version 0, matching every user's DB default until a reset bumps it.
        sessionVersion: typeof parsed?.sessionVersion === 'number' ? parsed.sessionVersion : 0,
      }
    }

    return null
  } catch {
    return null
  }
}

// Verifies the signature/expiry (decodeSession) AND that the cookie's
// embedded session_version still matches the user's current row — a
// password reset bumps that row, which invalidates every previously-issued
// cookie for that user on their very next request, not just new sign-ins.
export async function getSessionFromRequest(request: NextRequest): Promise<AuthSession | null> {
  return sessionFromCookie(request.cookies.get(AUTH_COOKIE_NAME)?.value)
}

/** Same check for server pages, which have no request object. */
export async function getServerSession(): Promise<AuthSession | null> {
  return sessionFromCookie((await cookies()).get(AUTH_COOKIE_NAME)?.value)
}

async function sessionFromCookie(raw: string | undefined): Promise<AuthSession | null> {
  const session = decodeSession(raw)
  if (!session) return null

  const user = await usersFindById(session.userId)
  // Suspended accounts count as signed out, so no route has to remember to check.
  if (!user || user.accountState === 'suspended' || user.sessionVersion !== session.sessionVersion) return null

  // The cookie's role is a snapshot from sign-in; the DB row is the truth, so a
  // demoted admin loses access (and a promoted one gains it) without re-signing in.
  return { ...session, role: user.role }
}

export function setSessionCookie(response: NextResponse, session: AuthSession) {
  response.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: encodeSession(session),
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  })
}
