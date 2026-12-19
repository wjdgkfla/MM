'use client'

import { useLocale } from './LocaleProvider'
import type { TranslationKey } from './translations'

// Lets server components show a translated string.
export function T({ k, vars }: { k: TranslationKey; vars?: Record<string, string | number> }) {
  return <>{useLocale().t(k, vars)}</>
}

// Same, for English text that has no key (see koPhrases.ts).
export function Tr({ text }: { text: string }) {
  return <>{useLocale().tr(text)}</>
}
