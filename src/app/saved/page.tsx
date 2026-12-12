'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ListingCard } from '@/components/ListingCard'
import { useFavorites } from '@/lib/useFavorites'
import { Listing, SavedSearch } from '@/lib/types'
import { useAuthSession } from '@/lib/auth/useAuthSession'
import { AuthRequiredCard } from '@/components/AuthRequiredCard'
import { useRouter } from 'next/navigation'
import { useLocale } from '@/lib/i18n/LocaleProvider'

function savedSearchUrl(search: SavedSearch): string {
  const params = new URLSearchParams()
  if (search.query) params.set('search', search.query)
  const category = search.filters?.category
  if (typeof category === 'string' && category) params.set('category', category)
  const campusLocation = search.filters?.campusLocation
  if (typeof campusLocation === 'string' && campusLocation) params.set('campusLocation', campusLocation)
  return `/?${params.toString()}`
}

export default function SavedPage() {
  const router = useRouter()
  const { t } = useLocale()
  const [savedListings, setSavedListings] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([])
  const { session, loading: authLoading } = useAuthSession()
  const { savedIds, savedSet, toggleFavorite } = useFavorites(session?.userId)

  useEffect(() => {
    if (!session) {
      setSavedSearches([])
      return
    }
    fetch('/api/saved-searches')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setSavedSearches(Array.isArray(data) ? data : []))
      .catch(() => setSavedSearches([]))
  }, [session])

  const removeSavedSearch = async (id: string) => {
    setSavedSearches((current) => current.filter((s) => s.id !== id))
    await fetch(`/api/saved-searches?id=${id}`, { method: 'DELETE' }).catch(() => {})
  }

  useEffect(() => {
    if (!session) {
      setLoading(false)
      return
    }
    if (savedIds.length === 0) {
      setSavedListings([])
      setLoadError(false)
      setLoading(false)
      return
    }

    setLoading(true)
    setLoadError(false)
    fetch(`/api/listings?ids=${savedIds.join(',')}`, { credentials: 'include' })
      .then((res) => {
        if (!res.ok) throw new Error(`Server error ${res.status}`)
        return res.json()
      })
      .then((data: Listing[]) => {
        const fetched = Array.isArray(data) ? data : []
        setSavedListings(fetched)
      })
      .catch(() => {
        setSavedListings([])
        setLoadError(true)
      })
      .finally(() => setLoading(false))
  }, [session, savedIds])

  if (authLoading) {
    return <div className="max-w-wide mx-auto px-6 py-10 text-sm" style={{ color: 'var(--m-muted)' }}>{t('common.loading')}</div>
  }

  if (!session) {
    return (
      <div className="max-w-narrow mx-auto px-6 py-8">
        <AuthRequiredCard
          title={t('saved.signInTitle')}
          description={t('saved.signInBody')}
          redirectTo="/saved"
        />
      </div>
    )
  }

  const handleToggleFavorite = (listingId: string) => {
    if (!session) {
      router.push('/sign-in?redirect=/saved')
      return
    }
    toggleFavorite(listingId)
  }

  return (
    <div className="max-w-wide mx-auto px-6 py-6 sm:py-8">
      <h1 className="font-display text-display-lg font-black" style={{ color: 'var(--m-ink)' }}>{t('saved.title')}</h1>
      <p className="mt-1 text-[13px]" style={{ color: 'var(--m-muted)' }}>
        {savedListings.length} {savedListings.length === 1 ? t('saved.item') : t('saved.items')}
      </p>

      {savedSearches.length > 0 ? (
        <div className="mt-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--m-muted)' }}>
            {t('saved.searches')}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {savedSearches.map((search) => (
              <div
                key={search.id}
                className="flex items-center gap-1 rounded-full border pl-3 pr-1 py-1 text-[13px]"
                style={{ borderColor: 'var(--m-line)' }}
              >
                <Link href={savedSearchUrl(search)} className="font-medium hover:underline" style={{ color: 'var(--m-ink)' }}>
                  {search.label}
                </Link>
                <button
                  type="button"
                  onClick={() => removeSavedSearch(search.id)}
                  aria-label={t('saved.removeSearch', { label: search.label })}
                  className="flex h-6 w-6 items-center justify-center rounded-full transition-colors hover:bg-[var(--m-soft)]"
                  style={{ color: 'var(--m-muted)' }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {loading ? (
        <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {[...Array(8)].map((_, index) => (
            <div key={index} className="aspect-square rounded-2xl bg-[var(--m-soft)] animate-pulse" />
          ))}
        </div>
      ) : loadError ? (
        <div className="mt-12 rounded-[var(--r-lg)] border p-16 text-center max-w-[480px] mx-auto" style={{ borderColor: 'var(--m-line)' }}>
          <p className="font-display text-display-xs font-black" style={{ color: 'var(--m-ink)' }}>{t('saved.loadErrorTitle')}</p>
          <p className="mt-1 text-[13px]" style={{ color: 'var(--m-muted)' }}>{t('saved.loadErrorBody')}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 inline-flex h-11 items-center rounded-full px-6 text-[13px] font-bold text-white"
            style={{ background: 'var(--m-pop)' }}
          >
            {t('common.retry')}
          </button>
        </div>
      ) : savedListings.length === 0 ? (
        <div className="mt-12 rounded-[var(--r-lg)] border p-16 text-center max-w-[480px] mx-auto" style={{ borderColor: 'var(--m-line)' }}>
          <svg viewBox="0 0 24 24" className="mx-auto h-9 w-9 mb-3" fill="none" stroke="currentColor" strokeWidth="1.6" style={{ color: 'var(--m-pop)' }}>
            <path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1l8.8 8.9 8.8-8.9a5 5 0 0 0 0-7.1Z" />
          </svg>
          <p className="font-display text-display-xs font-black" style={{ color: 'var(--m-ink)' }}>{t('saved.emptyTitle')}</p>
          <p className="mt-1 text-[13px]" style={{ color: 'var(--m-muted)' }}>{t('saved.emptyBody')}</p>
          <Link href="/" className="mt-5 inline-flex h-11 items-center rounded-full px-6 text-[13px] font-bold text-white" style={{ background: 'var(--m-pop)' }}>
            {t('saved.browse')}
          </Link>
        </div>
      ) : (
        <>
        {savedIds.length > savedListings.length ? (
          <p className="mt-4 text-xs" style={{ color: 'var(--m-muted)' }}>
            {t('saved.unavailable', { count: savedIds.length - savedListings.length })}
          </p>
        ) : null}
        <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {savedListings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              isSaved={savedSet.has(listing.id)}
              onToggleSave={handleToggleFavorite}
            />
          ))}
        </div>
        </>
      )}
    </div>
  )
}
