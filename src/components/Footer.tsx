'use client'

import Link from 'next/link'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import { SUPPORT_EMAIL } from '@/lib/support'

export function Footer() {
  const { t, tr } = useLocale()
  return (
    <footer className="mt-12 border-t border-[var(--m-line)] bg-white py-8">
      <div className="mx-auto w-full max-w-wide px-4">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
          <div className="text-center sm:text-left">
            <p className="text-base font-semibold text-[var(--m-ink)]">Mason Market</p>
            <p className="mt-0.5 text-sm text-[var(--m-muted)]">{tr('The student marketplace for George Mason University')}</p>
          </div>

          <nav className="hidden flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-[var(--m-muted)] sm:flex">
            <Link href="/browse" className="hover:text-[var(--m-green)]">{tr('Browse')}</Link>
            <Link href="/sell" className="hover:text-[var(--m-green)]">{tr('Sell')}</Link>
            <Link href="/saved" className="hover:text-[var(--m-green)]">{tr('Saved')}</Link>
            <Link href="/messages" className="hover:text-[var(--m-green)]">{tr('Messages')}</Link>
          </nav>
        </div>

        <p className="mt-6 text-center text-xs text-[var(--m-muted)]">
          © {new Date().getFullYear()}{tr(' Mason Market · GMU students only · Meet on campus · Check items before payment')}</p>
        <p className="mt-2 flex justify-center gap-4 text-xs text-[var(--m-muted)]">
          <Link href="/privacy" className="hover:text-[var(--m-green)]">{t('footer.privacy')}</Link>
          <Link href="/terms" className="hover:text-[var(--m-green)]">{t('footer.terms')}</Link>
          <a href={`mailto:${SUPPORT_EMAIL}`} className="hover:text-[var(--m-green)]">{t('footer.contact')}</a>
          <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Mason Market bug report')}&body=${encodeURIComponent('What happened?\n\nWhich page?\n\nPhone or computer?\n')}`} className="hover:text-[var(--m-green)]">{t('footer.reportBug')}</a>
        </p>
        <p className="mx-auto mt-2 max-w-narrow text-center text-xs text-[var(--m-muted)]">{t('footer.disclaimer')}</p>
      </div>
    </footer>
  )
}
