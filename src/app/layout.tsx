import type { Metadata, Viewport } from 'next'
import { GeistSans } from 'geist/font/sans'
import { Outfit, IBM_Plex_Mono } from 'next/font/google'
import './globals.css'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { MobileTabBar } from '@/components/MobileTabBar'
import { ToastContainer } from '@/components/Toast'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { UnreadMessagesProvider } from '@/lib/useUnreadMessages'
import { T } from '@/lib/i18n/T'

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
  display: 'swap',
})

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['500', '600'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  manifest: '/manifest.json',
  title: 'Mason Market | Buy & Sell at George Mason University',
  description:
    'The trusted student marketplace for George Mason University. Buy and sell textbooks, electronics, furniture, and more — safely on campus.',
  metadataBase: new URL('https://masonmarket-seven.vercel.app'),
  openGraph: {
    title: 'Mason Market | GMU Student Marketplace',
    description:
      'Buy and sell textbooks, electronics, furniture, and more — safely on campus at George Mason University.',
    type: 'website',
    siteName: 'Mason Market',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Mason Market | GMU Student Marketplace',
    description:
      'Buy and sell textbooks, electronics, furniture, and more — safely on campus at GMU.',
  },
}

export const viewport: Viewport = {
  themeColor: '#006B3C',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      {/* suppressHydrationWarning: browser extensions (e.g. Grammarly) inject
          attributes into <body> before React hydrates, causing false-positive
          hydration warnings. This only suppresses attribute mismatches on this
          element — child component mismatches still surface normally. */}
      <body
        className={`${GeistSans.variable} ${outfit.variable} ${ibmPlexMono.variable} flex min-h-screen flex-col`}
        suppressHydrationWarning
      >
        <LocaleProvider>
          <UnreadMessagesProvider>
            <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold">
              <T k="a11y.skipToContent" />
            </a>
            <Header />
            <div className="flex flex-1 flex-col pb-[60px] sm:pb-0">
              <div id="main" tabIndex={-1} className="flex-1">{children}</div>
              <Footer />
            </div>
            <MobileTabBar />
            <ToastContainer />
          </UnreadMessagesProvider>
        </LocaleProvider>
      </body>
    </html>
  )
}
