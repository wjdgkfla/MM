const normalizeEmail = (email: string) => email.trim().toLowerCase()

// Admin emails are configured via the ADMIN_EMAILS env var (comma-separated).
// ADMIN_EMAILS must be set explicitly — no hidden defaults.
const ADMIN_EMAILS =
  process.env.ADMIN_EMAILS?.split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean) ?? []

export function isDevelopmentAdminEmail(email: string) {
  return ADMIN_EMAILS.includes(normalizeEmail(email))
}

export function resolveSessionRole(email: string) {
  return isDevelopmentAdminEmail(email) ? 'admin' : 'student'
}
