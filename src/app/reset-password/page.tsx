'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { getSupabaseClient } from '@/lib/supabase/client'
import { useLocale } from '@/lib/i18n/LocaleProvider'

export default function ResetPasswordPage() {
  const { t, tr } = useLocale()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [link, setLink] = useState<'checking' | 'ready' | 'invalid'>('checking')

  useEffect(() => {
    // An expired or used link comes back as #error=...; read it before the SDK touches the URL.
    if (window.location.hash.includes('error')) {
      setLink('invalid')
      return
    }
    // A valid link fires PASSWORD_RECOVERY. No token at all fires nothing, so give up after a while.
    const timeout = setTimeout(() => setLink((current) => (current === 'ready' ? current : 'invalid')), 8000)
    // Supabase puts the recovery token in the URL hash — the client SDK handles it automatically
    const { data } = getSupabaseClient().auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setLink('ready')
    })
    return () => {
      clearTimeout(timeout)
      data.subscription.unsubscribe()
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (password !== confirm) { setError(t('reset.mismatch')); return }
    if (password.length < 6) { setError(t('reset.short')); return }
    setSubmitting(true)
    try {
      const supabase = getSupabaseClient()
      const { error: sbError } = await supabase.auth.updateUser({ password })
      if (sbError) throw sbError

      // Invalidate any already-issued Mason Market app cookie (e.g. one
      // stolen from a shared device) before the access token below is
      // revoked by the global signOut — a Supabase-only signOut doesn't
      // touch our separate signed cookie, so this step is what actually
      // closes that gap.
      const { data: currentSession } = await supabase.auth.getSession()
      const accessToken = currentSession?.session?.access_token
      let sessionsCleared = true
      if (accessToken) {
        const res = await fetch('/api/auth/invalidate-sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessToken }),
        }).catch(() => null)
        sessionsCleared = Boolean(res?.ok)
      }

      // Sign out all sessions globally — invalidates any attacker sessions too
      await supabase.auth.signOut({ scope: 'global' })
      // Clear our own session cookie via the sign-out API
      await fetch('/api/auth/sign-out', { method: 'POST' })
      if (!sessionsCleared) {
        setError(t('reset.sessionsNotCleared'))
        return
      }
      window.location.href = '/sign-in?reset=success'
    } catch (err) {
      setError(err instanceof Error ? err.message : t('reset.error'))
    } finally {
      setSubmitting(false)
    }
  }

  if (link === 'invalid') {
    return (
      <div className="flex min-h-[80vh] flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="font-display text-display-md font-black" style={{ color: 'var(--m-ink)' }}>{t('reset.invalidTitle')}</h1>
        <p className="text-sm" style={{ color: 'var(--m-muted)' }}>{t('reset.invalidBody')}</p>
        <Link href="/forgot-password" className="ui-btn-primary">{t('reset.newLink')}</Link>
      </div>
    )
  }

  if (link === 'checking') {
    return (
      <div className="flex min-h-[80vh] items-center justify-center px-4">
        <p className="text-sm" style={{ color: 'var(--m-muted)' }}>{t('reset.checking')}</p>
      </div>
    )
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-auth rounded-[var(--r-lg)] border bg-white p-8" style={{ borderColor: 'var(--m-line)' }}>
        <h1 className="font-display text-display-md font-black" style={{ color: 'var(--m-ink)' }}>{t('reset.title')}</h1>
        <p className="mt-1 text-[13px]" style={{ color: 'var(--m-muted)' }}>{t('reset.subtitle')}</p>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: 'var(--m-ink)' }}>{t('reset.password')}</label>
            <input type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} placeholder={t('reset.hint')} className="ui-input" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: 'var(--m-ink)' }}>{t('reset.confirm')}</label>
            <input type="password" required minLength={6} value={confirm} onChange={e => setConfirm(e.target.value)} placeholder={t('reset.repeat')} className="ui-input" />
          </div>
          {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{tr(error)}</p> : null}
          <button type="submit" disabled={submitting} className="ui-btn-primary w-full">
            {submitting ? t('reset.saving') : t('reset.submit')}
          </button>
        </form>
      </div>
    </div>
  )
}
