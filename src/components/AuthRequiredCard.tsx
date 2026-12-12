'use client'

import Link from 'next/link'
import { useLocale } from '@/lib/i18n/LocaleProvider'

type AuthRequiredCardProps = {
  title: string
  description: string
  redirectTo: string
}

export function AuthRequiredCard({ title, description, redirectTo }: AuthRequiredCardProps) {
  const { t } = useLocale()
  return (
    <div className="ui-surface p-6 text-center">
      <h2 className="text-xl font-semibold text-[var(--m-ink)]">{title}</h2>
      <p className="mt-2 text-sm text-[var(--m-muted)]">{description}</p>
      <div className="mt-4 flex justify-center gap-2">
        <Link href={`/sign-in?redirect=${encodeURIComponent(redirectTo)}`} className="ui-btn-primary">
          {t('auth.signIn')}
        </Link>
        <Link href={`/sign-up?redirect=${encodeURIComponent(redirectTo)}`} className="ui-btn-secondary">
          {t('auth.signUp')}
        </Link>
      </div>
    </div>
  )
}
