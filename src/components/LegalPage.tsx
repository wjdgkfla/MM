'use client'

import { useLocale } from '@/lib/i18n/LocaleProvider'

export interface LegalDoc {
  title: string
  updated: string
  sections: { heading: string; body: string[] }[]
}

export function LegalPage({ en, ko }: { en: LegalDoc; ko: LegalDoc }) {
  const { locale } = useLocale()
  const doc = locale === 'ko' ? ko : en
  return (
    <article className="mx-auto max-w-narrow px-6 py-8">
      <h1 className="font-display text-display-lg font-black text-[var(--m-ink)]">{doc.title}</h1>
      <p className="mt-1 text-sm text-[var(--m-muted)]">{doc.updated}</p>
      {doc.sections.map((section) => (
        <section key={section.heading} className="mt-6">
          <h2 className="text-lg font-semibold text-[var(--m-ink)]">{section.heading}</h2>
          {section.body.map((paragraph) => (
            <p key={paragraph} className="mt-2 text-sm leading-6 text-[var(--m-ink)]">{paragraph}</p>
          ))}
        </section>
      ))}
    </article>
  )
}
