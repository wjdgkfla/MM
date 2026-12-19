'use client'

import Link from 'next/link'
import { useLocale } from '@/lib/i18n/LocaleProvider'

const CHAT: { mine: boolean; text: string }[] = [
  { mine: true, text: 'Hi, is it still available?' },
  { mine: false, text: 'Yes! I used it for MATH 113.' },
  { mine: true, text: 'Could we meet at the Johnson Center at 3 today?' },
  { mine: false, text: 'Sounds good. See you at the front entrance.' },
]

const REASONS = [
  ['GMU students only', 'You need to verify a @gmu.edu or @masonlive.gmu.edu email to join.'],
  ['Meet around campus', 'Pick a Fairfax, Arlington or Sci-Tech building as your meeting spot, or type your own.'],
  ['Pass on your room too', 'List your apartment contract as a sublease.'],
]

function BigButton({ href, label }: { href: string; label: string }) {
  const { tr } = useLocale()
  return (
    <Link href={href} className="ui-btn-primary flex h-[52px] w-full items-center justify-center text-[16px] sm:inline-flex sm:w-auto sm:px-8">
      {tr(label)}
    </Link>
  )
}

/** What visitors see before signing in. Listings are open; messaging and posting need an account. */
export function Landing() {
  const { tr, locale } = useLocale()
  // The English line is longer, so it needs a smaller size to stay on two lines per sentence.
  const headline = locale === 'ko' ? 'text-[38px] md:text-[56px]' : 'text-[34px] md:text-[42px]'
  const heading = 'text-[26px] font-extrabold tracking-tight text-[var(--m-ink)] sm:text-[32px]'

  return (
    <main className="break-keep bg-[var(--m-soft)] pb-4">
      <div className="mx-auto w-full max-w-5xl px-5">
        <section className="grid items-center gap-7 py-10 md:grid-cols-2 md:gap-14 md:py-16">
          <div>
            <h1 className={`${headline} font-extrabold leading-tight tracking-tight text-[var(--m-ink)]`}>
              <span className="block">{tr('Is this still available?')}</span>
              <span className="block">{tr('That’s all it takes.')}</span>
            </h1>
            <p className="mb-7 mt-4 text-[17px] leading-relaxed text-[var(--m-muted)]">
              {tr('Message another GMU student, agree on a time, and meet on campus.')}
            </p>
            <BigButton href="/sign-up?redirect=/" label="Sign up with GMU email" />
          </div>

          <figure className="flex flex-col gap-2.5 rounded-3xl bg-white p-5 text-[15px] leading-normal">
            <p className="flex justify-between rounded-2xl bg-[var(--m-green-soft)] px-4 py-3 font-bold text-[var(--m-ink)]">
              <span>{tr('Graphing calculator')}</span>
              <span className="tabular-nums">$45</span>
            </p>
            {CHAT.map((line, i) => (
              <p
                key={line.text}
                className={`chat-pop max-w-[82%] rounded-[18px] px-4 py-2.5 ${line.mine ? 'self-end bg-[var(--m-green)] text-white' : 'self-start bg-[var(--m-soft)] text-[var(--m-ink)]'}`}
                style={{ animationDelay: `${i * 0.28}s` }}
              >
                {tr(line.text)}
              </p>
            ))}
            <figcaption className="self-center text-[12px] text-[var(--m-muted)]">{tr('Example chat')}</figcaption>
          </figure>
        </section>

        <section className="py-8">
          <h2 className={heading}>{tr('What is Mason Market?')}</h2>
          <p className="mt-4 max-w-[60ch] text-[18px] leading-relaxed text-[var(--m-ink)]">
            {tr('A secondhand marketplace for George Mason students. Buy, sell or give away textbooks, electronics, furniture and clothes, and post apartment subleases.')}
          </p>
          <div className="mt-7 grid gap-3.5 md:grid-cols-3">
            {REASONS.map(([title, body], i) => (
              <div key={title} className={`rounded-[20px] p-7 ${i === 0 ? 'bg-[var(--m-green)] text-white' : 'bg-white text-[var(--m-ink)]'}`}>
                <h3 className="text-[20px] font-bold">{tr(title)}</h3>
                <p className={`mt-2 leading-relaxed ${i === 0 ? 'text-white/85' : 'text-[var(--m-muted)]'}`}>{tr(body)}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="py-8">
          <h2 className={heading}>{tr('Take a look around')}</h2>
          <p className="mb-6 mt-4 text-[17px] leading-relaxed text-[var(--m-ink)]">
            {tr('Anyone can view the listings. To message a seller or post something, sign up or log in.')}
          </p>
          <BigButton href="/browse" label="Continue as guest" />
        </section>
      </div>
    </main>
  )
}
