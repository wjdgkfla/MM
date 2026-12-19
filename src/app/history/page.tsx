'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { AuthRequiredCard } from '@/components/AuthRequiredCard'
import { useAuthSession } from '@/lib/auth/useAuthSession'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import { Category, formatPrice, Transaction } from '@/lib/types'

type Sale = Transaction & { listingTitle: string; listingCategory: Category }

export default function HistoryPage() {
  const { t, tr } = useLocale()
  const { session, loading } = useAuthSession()
  const [sales, setSales] = useState<Sale[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!session) return
    fetch('/api/transactions')
      .then((res) => {
        if (!res.ok) throw new Error()
        return res.json()
      })
      .then(setSales)
      .catch(() => setFailed(true))
  }, [session])

  if (loading) return <p className="mx-auto max-w-narrow px-6 py-10 text-sm text-[var(--m-muted)]">{t('common.loading')}</p>
  if (!session) {
    return (
      <div className="mx-auto max-w-narrow px-6 py-8">
        <AuthRequiredCard title={t('history.title')} description={t('history.signIn')} redirectTo="/history" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-narrow px-6 py-10">
      <h1 className="mb-6 text-2xl font-bold text-[var(--m-ink)]">{t('history.title')}</h1>
      {failed ? <p role="alert">{t('history.error')}</p> : null}
      {!failed && !sales ? <p className="text-sm text-[var(--m-muted)]">{t('common.loading')}</p> : null}
      {sales && sales.length === 0 ? <p className="text-sm text-[var(--m-muted)]">{t('history.empty')}</p> : null}
      <ul className="space-y-3">
        {sales?.map((sale) => (
          <li key={sale.id} className="ui-surface flex items-center justify-between gap-3 p-4">
            <Link
              href={`/messages?listingId=${sale.listingId}&peerId=${sale.buyerId === session.userId ? sale.sellerId : sale.buyerId}`}
              className="min-w-0 truncate font-semibold text-[var(--m-ink)]"
            >
              {sale.listingTitle}
            </Link>
            <span className="shrink-0 text-right text-sm text-[var(--m-muted)]">
              {t(sale.buyerId === session.userId ? 'history.bought' : 'history.sold')} · {tr(formatPrice(sale.agreedPrice ?? sale.askingPrice, sale.listingCategory))}
              <br />
              {t(sale.status === 'completed' ? 'history.completed' : sale.status === 'cancelled' ? 'history.cancelled' : 'history.open')}
              {' · '}
              {new Date(sale.createdAt).toLocaleDateString()}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
