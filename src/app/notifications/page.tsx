'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { AuthRequiredCard } from '@/components/AuthRequiredCard'
import { useAuthSession } from '@/lib/auth/useAuthSession'
import { Notification } from '@/lib/types'
import { formatRecency } from '@/lib/time'
import { useLocale } from '@/lib/i18n/LocaleProvider'

export default function NotificationsPage() {
  const { t, tr } = useLocale()
  const { session, loading } = useAuthSession()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loadingList, setLoadingList] = useState(true)
  const [loadError, setLoadError] = useState(false)

  const load = () => {
    if (!session) return
    setLoadingList(true)
    setLoadError(false)
    fetch('/api/notifications')
      .then((res) => {
        if (!res.ok) throw new Error(`Server error ${res.status}`)
        return res.json()
      })
      .then((data) => setNotifications(Array.isArray(data) ? data : []))
      .catch(() => {
        setNotifications([])
        setLoadError(true)
      })
      .finally(() => setLoadingList(false))
  }

  useEffect(load, [session])

  const markRead = async (id: string) => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      if (!res.ok) throw new Error('Failed to mark notification read')
      setNotifications((current) => current.map((n) => n.id === id ? { ...n, isRead: true } : n))
    } catch (err) {
      console.error(err)
    }
  }

  const markAllRead = async () => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all: true }),
      })
      if (!res.ok) throw new Error('Failed to mark all notifications read')
      setNotifications((current) => current.map((n) => ({ ...n, isRead: true })))
    } catch (err) {
      console.error(err)
    }
  }

  if (loading) return <div className="mx-auto max-w-narrow px-6 py-10 text-sm text-[var(--m-muted)]">{t('common.loading')}</div>
  if (!session) {
    return (
      <div className="mx-auto max-w-narrow px-6 py-8">
        <AuthRequiredCard title={t('notifications.signInTitle')} description={t('notifications.signInBody')} redirectTo="/notifications" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-content px-6 py-8">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-display-lg font-black text-[var(--m-ink)]">{t('notifications.title')}</h1>
          <p className="mt-1 text-sm text-[var(--m-muted)]">{t('notifications.subtitle')}</p>
        </div>
        <button type="button" onClick={markAllRead} className="ui-btn-secondary">{t('notifications.markAll')}</button>
      </div>

      <div className="mt-6 space-y-2">
        {loadingList ? (
          <div className="h-28 rounded-xl bg-[var(--m-soft)] animate-pulse" />
        ) : loadError ? (
          <div className="rounded-xl border border-dashed p-8 text-center text-sm" style={{ borderColor: 'var(--m-line)' }}>
            <p style={{ color: 'var(--m-ink)' }}>{t('notifications.loadError')}</p>
            <button type="button" onClick={load} className="mt-3 text-sm font-medium" style={{ color: 'var(--m-green)' }}>
              {t('common.retry')}
            </button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center text-sm text-[var(--m-muted)]" style={{ borderColor: 'var(--m-line)' }}>
            {t('notifications.empty')}
          </div>
        ) : notifications.map((notification) => (
          <div key={notification.id} className="rounded-xl border bg-white p-4" style={{ borderColor: notification.isRead ? 'var(--m-line)' : 'var(--m-green)' }}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-[var(--m-ink)]">{notification.title}</p>
                <p className="mt-1 text-sm text-[var(--m-muted)]">{notification.body}</p>
                <p className="mt-2 text-xs text-[var(--m-muted)]">{tr(formatRecency(notification.createdAt))}</p>
              </div>
              {!notification.isRead ? <span className="mt-1 h-2 w-2 rounded-full bg-[var(--m-pop)]" /> : null}
            </div>
            <div className="mt-3 flex gap-3">
              {notification.link ? (
                <Link href={notification.link} onClick={() => markRead(notification.id)} className="text-sm font-medium text-[var(--m-green)]">{t('notifications.open')}</Link>
              ) : null}
              {!notification.isRead ? (
                <button type="button" onClick={() => markRead(notification.id)} className="text-sm font-medium text-[var(--m-muted)]">{t('notifications.markRead')}</button>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
