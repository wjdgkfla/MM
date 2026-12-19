'use client'

import { useEffect, useState } from 'react'
import { AuthRequiredCard } from '@/components/AuthRequiredCard'
import { useAuthSession } from '@/lib/auth/useAuthSession'
import { User } from '@/lib/types'
import { getSupabaseClient } from '@/lib/supabase/client'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import { getPushSubscription, isPushSupported, subscribeToPush, unsubscribeFromPush } from '@/lib/pushSubscription'

export default function SettingsPage() {
  const { t, tr } = useLocale()
  const { session, loading } = useAuthSession()
  const [user, setUser] = useState<User | null>(null)
  const [marketingEmailOptIn, setMarketingEmailOptIn] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [pushSupported, setPushSupported] = useState(false)
  const [pushSubscribed, setPushSubscribed] = useState(false)
  const [pushBusy, setPushBusy] = useState(false)
  const [dataLoading, setDataLoading] = useState(true)
  const [password, setPassword] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [blocked, setBlocked] = useState<{ id: string; name: string }[]>([])

  useEffect(() => {
    if (!session) return
    fetch('/api/blocks')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setBlocked(Array.isArray(data) ? data : []))
      .catch(() => {})
  }, [session])

  const unblock = async (id: string) => {
    const res = await fetch(`/api/blocks?blockedId=${id}`, { method: 'DELETE' }).catch(() => null)
    if (res?.ok) setBlocked((current) => current.filter((user) => user.id !== id))
    else setMessage(t('settings.saveError'))
  }

  useEffect(() => {
    if (!session) return
    fetch('/api/profile')
      .then((res) => res.json())
      .then((payload) => {
        setUser(payload.user)
        setMarketingEmailOptIn(Boolean(payload.user?.marketingEmailOptIn))
      })
      .catch(() => setMessage(t('settings.loadError')))
      .finally(() => setDataLoading(false))
  }, [session, t])

  useEffect(() => {
    if (!session || !isPushSupported()) return
    setPushSupported(true)
    getPushSubscription().then((sub) => setPushSubscribed(Boolean(sub)))
  }, [session])

  const togglePush = async () => {
    setPushBusy(true)
    try {
      const ok = pushSubscribed ? await unsubscribeFromPush() : await subscribeToPush()
      if (ok) setPushSubscribed(!pushSubscribed)
    } finally {
      setPushBusy(false)
    }
  }

  const save = async () => {
    setSaving(true)
    setMessage('')
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ marketingEmailOptIn }),
      })
      if (!res.ok) throw new Error(t('settings.saveError'))
      setMessage(t('settings.saved'))
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t('settings.saveError'))
    } finally {
      setSaving(false)
    }
  }

  const deleteAccount = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!session || !window.confirm(tr(t('settings.deleteConfirm')))) return
    setDeleting(true)
    setDeleteError('')
    try {
      const { data, error } = await getSupabaseClient().auth.signInWithPassword({ email: session.email, password })
      if (error || !data.session) return setDeleteError(t('settings.wrongPassword'))
      const res = await fetch('/api/profile', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken: data.session.access_token }),
      })
      if (!res.ok) return setDeleteError(t('settings.deleteError'))
      window.location.assign('/')
    } catch {
      setDeleteError(t('settings.deleteError'))
    } finally {
      setDeleting(false)
    }
  }

  const skeleton = (
    <div className="mx-auto max-w-narrow px-6 py-8">
      <div className="h-9 w-40 rounded-lg bg-[var(--m-soft)] animate-pulse" />
      <div className="mt-2 h-4 w-64 rounded bg-[var(--m-soft)] animate-pulse" />
      <div className="ui-surface mt-6 space-y-4 p-5">
        <div className="h-5 w-full rounded bg-[var(--m-soft)] animate-pulse" />
        <div className="h-5 w-3/4 rounded bg-[var(--m-soft)] animate-pulse" />
      </div>
    </div>
  )

  if (loading) return skeleton
  if (!session) {
    return (
      <div className="mx-auto max-w-narrow px-6 py-8">
        <AuthRequiredCard title={t('settings.signInTitle')} description={t('settings.signInBody')} redirectTo="/settings" />
      </div>
    )
  }
  if (dataLoading) return skeleton

  return (
    <div className="mx-auto max-w-narrow px-6 py-8">
      <h1 className="font-display text-display-lg font-black text-[var(--m-ink)]">{t('settings.title')}</h1>
      <p className="mt-1 text-sm text-[var(--m-muted)]">{t('settings.subtitle', { email: user?.gmuEmail || session.email })}</p>

      <section className="ui-surface mt-6 space-y-4 p-5">
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={marketingEmailOptIn}
            onChange={(e) => setMarketingEmailOptIn(e.target.checked)}
            className="mt-1 h-4 w-4"
          />
          <span>
            <span className="block font-semibold text-[var(--m-ink)]">{t('settings.emails')}</span>
            <span className="block text-sm text-[var(--m-muted)]">{t('settings.emailsBody')}</span>
          </span>
        </label>

        {pushSupported ? (
          <div className="flex items-start justify-between gap-3 border-t pt-4" style={{ borderColor: 'var(--m-line)' }}>
            <span>
              <span className="block font-semibold text-[var(--m-ink)]">{t('settings.push')}</span>
              <span className="block text-sm text-[var(--m-muted)]">
                {pushSubscribed ? t('settings.pushOn') : t('settings.pushOff')}
              </span>
            </span>
            <button
              type="button"
              onClick={togglePush}
              disabled={pushBusy}
              className="ui-btn-secondary shrink-0"
            >
              {pushBusy ? '...' : pushSubscribed ? t('settings.turnOff') : t('settings.turnOn')}
            </button>
          </div>
        ) : null}

        {message ? <p className="text-sm text-[var(--m-ink)]">{message}</p> : null}
        <button type="button" onClick={save} disabled={saving} className="ui-btn-primary">{saving ? t('common.saving') : t('settings.save')}</button>
      </section>

      <section className="ui-surface mt-6 space-y-3 p-5">
        <h2 className="font-semibold text-[var(--m-ink)]">{t('settings.blocked')}</h2>
        {blocked.length === 0 ? <p className="text-sm text-[var(--m-muted)]">{t('settings.noBlocked')}</p> : null}
        {blocked.map((user) => (
          <div key={user.id} className="flex items-center justify-between gap-3">
            <span className="min-w-0 truncate text-sm text-[var(--m-ink)]">{user.name}</span>
            <button type="button" onClick={() => unblock(user.id)} className="ui-btn-secondary shrink-0">
              {t('settings.unblock')}
            </button>
          </div>
        ))}
      </section>

      <form onSubmit={deleteAccount} className="ui-surface mt-6 space-y-3 p-5">
        <h2 className="font-semibold text-red-700">{t('settings.deleteTitle')}</h2>
        <p className="text-sm text-[var(--m-muted)]">{t('settings.deleteBody')}</p>
        <label className="block text-sm font-medium text-[var(--m-ink)]">
          {t('settings.deletePassword')}
          <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="ui-input mt-2" />
        </label>
        {deleteError ? <p role="alert" className="text-sm text-red-700">{deleteError}</p> : null}
        <button type="submit" disabled={deleting} className="rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">
          {deleting ? t('settings.deleting') : t('settings.deleteButton')}
        </button>
      </form>
    </div>
  )
}
