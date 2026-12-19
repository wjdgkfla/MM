'use client'

import Image from 'next/image'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Category, Condition, CampusLocation, PickupZone, ListingKind, formatPrice } from '@/lib/types'
import { CATEGORY_LABELS, CONDITION_LABELS, LOCATION_LABELS, PICKUP_ZONE_LABELS, CAMPUS_ZONE_MAP, zoneFor } from '@/lib/types'
import { useAuthSession } from '@/lib/auth/useAuthSession'
import { AuthRequiredCard } from '@/components/AuthRequiredCard'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import { adjustIndexForPhotoAction, applyPhotoAction, filesToDataUrls, uploadImages } from '@/lib/photoCollection'
import { formatRecency } from '@/lib/time'

type SellFormState = {
  title: string
  price: string
  category: Category
  condition: Condition
  description: string
  campusLocation: CampusLocation
  pickupZone: PickupZone
  pickupNotes: string
  courseCode: string
  professorName: string
  edition: string
  bundleNotes: string
  tags: string
  listingKind: ListingKind
}

const DRAFT_KEY = 'mm_sell_draft'

export default function SellPage() {
  const router = useRouter()
  const { t, locale, tr } = useLocale()
  const { session, loading: authLoading } = useAuthSession()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [showDraftBanner, setShowDraftBanner] = useState(false)
  const [draftPreview, setDraftPreview] = useState<{ title: string; savedAt: string } | null>(null)
  const draftTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isFirstRender = useRef(true)
  const [imagePreviews, setImagePreviews] = useState<string[]>([])
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [coverIndex, setCoverIndex] = useState(0)
  const [form, setForm] = useState<SellFormState>({
    title: '',
    price: '',
    category: 'textbooks',
    condition: 'good',
    description: '',
    campusLocation: 'fairfax',
    pickupZone: 'jc-lobby',
    pickupNotes: '',
    courseCode: '',
    professorName: '',
    edition: '',
    bundleNotes: '',
    tags: '',
    listingKind: 'sell',
  })

  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const kind = params.get('kind')
    const q = params.get('q')
    if (params.get('category') === 'sublease') {
      setForm(prev => ({ ...prev, category: 'sublease', pickupZone: 'custom' }))
    }
    if (kind === 'wanted' || kind === 'sell') {
      setForm(prev => ({ ...prev, listingKind: kind as ListingKind }))
    }
    if (q) {
      setForm(prev => ({ ...prev, title: q }))
    }
  }, [])

  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        // Back-compat: older drafts stored the form object directly with no
        // wrapper/timestamp — treat that shape as a draft with an unknown save time.
        const draftForm = parsed?.form || parsed
        if ((typeof draftForm?.title === 'string' && draftForm.title) || (typeof draftForm?.description === 'string' && draftForm.description)) {
          setShowDraftBanner(true)
          setDraftPreview({
            title: draftForm.title || draftForm.description.slice(0, 60),
            savedAt: typeof parsed?.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
          })
        }
      }
    } catch {}
  }, [])

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current)
    draftTimerRef.current = setTimeout(() => {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ form, savedAt: new Date().toISOString() }))
    }, 500)
    return () => {
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current)
    }
  }, [form])

  const parsedTags = useMemo(
    () =>
      form.tags
        .split(',')
        .map((tag) => tag.trim().toLowerCase().replace(/[^a-z0-9-]/g, ''))
        .filter(Boolean)
        .slice(0, 5),
    [form.tags]
  )

  const handleImageChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const newFiles = Array.from(event.target.files || [])
    event.target.value = ''
    if (newFiles.length === 0) return

    const combined = [...imageFiles, ...newFiles].slice(0, 4)
    try {
      const urls = await filesToDataUrls(combined)
      setImagePreviews(urls)
      setImageFiles(combined)
    } catch {
      setError('Could not load selected images. Please try different files.')
    }
  }

  const movePhoto = (from: number, to: number) => {
    const action = { type: 'move' as const, from, to }
    setImagePreviews((current) => applyPhotoAction(current, action))
    setImageFiles((current) => applyPhotoAction(current, action))
    setCoverIndex((current) => adjustIndexForPhotoAction(current, action))
  }

  const removePhoto = (index: number) => {
    const action = { type: 'remove' as const, index }
    setImagePreviews((current) => applyPhotoAction(current, action))
    setImageFiles((current) => applyPhotoAction(current, action))
    setCoverIndex((current) => Math.max(0, Math.min(adjustIndexForPhotoAction(current, action), imagePreviews.length - 2)))
  }

  const validate = () => {
    if (form.listingKind === 'sell' && imageFiles.length === 0)
      return 'At least 1 photo is required for selling listings.'
    if (form.title.trim().length < 5) return 'Title should be at least 5 characters.'
    if (form.description.trim().length < 15) return 'Description should be at least 15 characters.'
    if (form.pickupNotes.trim().length < (form.pickupZone === 'custom' ? 3 : 6)) return 'Pickup notes should be at least 6 characters.'
    const price = Number(form.price)
    if (!Number.isFinite(price) || price < 0 || price > 50_000) return 'Price must be between $0 and $50,000.'
    if (form.category === 'textbooks' && form.courseCode.trim().length > 0 && form.courseCode.trim().length < 3) {
      return 'Course code should be at least 3 characters when provided.'
    }
    return ''
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const validationError = validate()
    if (validationError) {
      setError(validationError)
      return
    }

    setSubmitting(true)

    try {
      let finalImageUrls: string[] = []
      if (imageFiles.length > 0) {
        try {
          finalImageUrls = await uploadImages(imageFiles)
        } catch (uploadErr) {
          // Stop submission and tell the user — don't silently post without photos.
          const msg = uploadErr instanceof Error ? uploadErr.message : 'Image upload failed'
          setError(`${msg}. Please remove the images or try again before posting.`)
          setSubmitting(false)
          return
        }
      }

      const res = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          title: form.title.trim(),
          description: form.description.trim(),
          price: Number(form.price),
          tags: parsedTags,
          imageUrls: finalImageUrls,
          coverImageUrl: finalImageUrls[coverIndex] || finalImageUrls[0],
          listingKind: form.listingKind,
          courseCode: form.courseCode.trim(),
          professorName: form.professorName.trim(),
          edition: form.edition.trim(),
          bundleNotes: form.bundleNotes.trim(),
        }),
      })

      if (!res.ok) {
        const payload = await res.json().catch(() => null)
        throw new Error(payload?.error || 'Failed to create listing')
      }

      const listing = await res.json()
      localStorage.removeItem(DRAFT_KEY)
      router.push(`/my-listings/${listing.id}/edit?posted=1`)
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Failed to create listing. If your session looks wrong, sign out and back in before retrying.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (authLoading) {
    return <div className="max-w-narrow mx-auto px-4 py-10 text-sm" style={{ color: 'var(--m-muted)' }}>{tr('Loading…')}</div>
  }

  if (!session) {
    return (
      <div className="max-w-narrow mx-auto px-4 py-8">
        <AuthRequiredCard
          title={tr('Sign in to post listings')}
          description={tr('Posting is restricted to signed-in GMU users.')}
          redirectTo="/sell"
        />
      </div>
    )
  }

  return (
    <div className="max-w-wide mx-auto px-6 py-8">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_380px]">
        <div className="max-w-narrow">
          <h1 className="font-display text-display-lg font-black leading-[0.98] mt-2" style={{ color: 'var(--m-ink)' }}>
            {locale === 'en' ? <>{tr('Post something')}<br />{tr('worth keeping.')}</> : t('sell.title')}
          </h1>
          <p className="text-[14px] mt-2 max-w-[420px]" style={{ color: 'var(--m-muted)' }}>
            {t('sell.subtitle')}
          </p>

          <div className="mt-6 mb-6 rounded-xl border bg-[var(--m-soft)] px-4 py-3 text-sm" style={{ borderColor: 'var(--m-line)', color: 'var(--m-ink)' }}>{tr('Signed in as ')}<span className="font-medium">{session.displayName}</span> ({session.email}{tr(') with the')}{' '}
            <span className="font-medium">{session.role}</span>{tr(' role.')}</div>

          {showDraftBanner && draftPreview && (
            <div className="mb-4 flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm" style={{ borderColor: 'var(--m-gold)', background: 'var(--m-gold-soft)' }}>
              <div>
                <p style={{ color: 'var(--m-ink)' }}>{tr('Unsaved draft from ')}{tr(formatRecency(draftPreview.savedAt))}: <span className="font-medium">&ldquo;{draftPreview.title}&rdquo;</span>
                </p>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--m-gold-text)' }}>{tr('Restoring will overwrite anything you\'ve typed on this page so far.')}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  className="font-semibold hover:underline"
                  style={{ color: 'var(--m-gold-text)' }}
                  onClick={() => {
                    try {
                      const saved = localStorage.getItem(DRAFT_KEY)
                      if (saved) {
                        const parsed = JSON.parse(saved)
                        const draftForm = parsed?.form || parsed
                        setForm(prev => {
                          const next = { ...prev, ...draftForm }
                          return { ...next, pickupZone: zoneFor(next.campusLocation, next.pickupZone) }
                        })
                      }
                    } catch {}
                    setShowDraftBanner(false)
                  }}
                >{tr('Restore')}</button>
                <button
                  type="button"
                  className="font-semibold text-[var(--m-muted)] hover:underline"
                  onClick={() => {
                    localStorage.removeItem(DRAFT_KEY)
                    setShowDraftBanner(false)
                  }}
                >{tr('Discard')}</button>
              </div>
            </div>
          )}

          <form id="sell-form" onSubmit={handleSubmit} className="space-y-5">
            {/* Section 1: Listing type */}
            <section className="rounded-[var(--r-lg)] border bg-white p-6" style={{ borderColor: 'var(--m-line)' }}>
              <div className="mb-4 flex items-center gap-2">
                <span className="grid h-6 w-6 place-items-center rounded-full font-mono-label text-[10px] font-bold text-white" style={{ background: 'var(--m-ink)' }}>
                  1
                </span>
                <p className="font-display text-display-xs font-black">{tr('What are you posting?')}</p>
              </div>
              <div className="flex rounded-xl border bg-[var(--m-soft)] p-1" style={{ borderColor: 'var(--m-line)' }}>
                {([
                  ['sell', 'Selling', 'I have something to sell'],
                  ['wanted', 'Wanted', "I'm looking for something"],
                ] as Array<[ListingKind, string, string]>).map(([value, label, hint]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setForm({ ...form, listingKind: value })}
                    className={`flex-1 rounded-lg px-4 py-3 text-left transition-colors ${form.listingKind === value ? 'bg-white shadow-sm' : ''}`}
                    style={{ border: 'none', cursor: 'pointer' }}
                  >
                    <p className={`text-sm font-bold ${form.listingKind === value ? 'text-[var(--m-ink)]' : 'text-[var(--m-muted)]'}`}>{tr(label)}</p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--m-muted)' }}>{hint}</p>
                  </button>
                ))}
              </div>
            </section>

            {/* Section 2: Photos */}
            <section className="rounded-[var(--r-lg)] border bg-white p-6" style={{ borderColor: 'var(--m-line)' }}>
              <div className="mb-4 flex items-center gap-2">
                <span
                  className="grid h-6 w-6 place-items-center rounded-full font-mono-label text-[10px] font-bold text-white"
                  style={{ background: 'var(--m-ink)' }}
                >
                  2
                </span>
                <p className="font-display text-display-xs font-black">{tr('Photos')}</p>
              </div>
              <div>
                <label htmlFor="sell-field-1" className="block text-sm font-medium mb-2" style={{ color: 'var(--m-ink)' }}>{tr('Photos ')}{form.listingKind === 'sell' ? <span className="text-red-500">*</span> : <span style={{ color: 'var(--m-muted)' }}>{tr('(optional for Wanted)')}</span>}
                </label>
                <input id="sell-field-1"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageChange}
                  className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--m-pop)] file:px-3 file:py-2 file:text-white"
                  style={{ color: 'var(--m-muted)' }}
                />
                <p className="mt-1 text-xs" style={{ color: 'var(--m-muted)' }}>
                  {form.listingKind === 'sell' ? tr('At least 1 photo required.') : tr('Optional for Wanted posts.')}{tr(' Up to 4 images.')}</p>
                {imagePreviews.length > 0 ? (
                  <div className="mt-3 grid grid-cols-4 gap-2">
                    {imagePreviews.map((src, index) => (
                      <div key={`${src}-${index}`} className="relative aspect-square w-full overflow-hidden rounded-lg border" style={{ borderColor: index === coverIndex ? 'var(--m-green)' : 'var(--m-line)' }}>
                        <Image src={src} alt={tr(`Preview ${index + 1}`)} fill className="object-cover" unoptimized />
                        <div className="absolute inset-x-1 bottom-1 flex justify-center gap-1">
                          <button type="button" onClick={() => setCoverIndex(index)} className="rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--m-ink)]">
                            {index === coverIndex ? tr('Cover') : tr('Set')}
                          </button>
                          <button type="button" onClick={() => movePhoto(index, index - 1)} disabled={index === 0} className="rounded bg-white/90 px-1.5 py-0.5 text-[10px] disabled:opacity-40">&lt;</button>
                          <button type="button" onClick={() => movePhoto(index, index + 1)} disabled={index === imagePreviews.length - 1} className="rounded bg-white/90 px-1.5 py-0.5 text-[10px] disabled:opacity-40">&gt;</button>
                          <button type="button" onClick={() => removePhoto(index)} className="rounded bg-white/90 px-1.5 py-0.5 text-[10px] text-red-700">{tr('Remove')}</button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </section>

            {/* Section 3: Basics */}
            <section className="rounded-[var(--r-lg)] border bg-white p-6" style={{ borderColor: 'var(--m-line)' }}>
              <div className="mb-4 flex items-center gap-2">
                <span
                  className="grid h-6 w-6 place-items-center rounded-full font-mono-label text-[10px] font-bold text-white"
                  style={{ background: 'var(--m-ink)' }}
                >
                  3
                </span>
                <p className="font-display text-display-xs font-black">{tr('Basics')}</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="sell-field-2" className="block text-sm font-medium mb-2" style={{ color: 'var(--m-ink)' }}>{tr('Title *')}</label>
                  <input id="sell-field-2"
                    type="text"
                    required
                    maxLength={100}
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder={tr('e.g. TI-84 calculator used in STAT 250')}
                    className="ui-input"
                  />
                  <p className="mt-1 text-right text-xs" style={{ color: 'var(--m-muted)' }}>{form.title.length}/100</p>
                </div>

                <div className="rounded-xl bg-[var(--m-soft)] p-3 sm:p-4">
                  <p className="text-sm font-medium mb-3" style={{ color: 'var(--m-ink)' }}>{tr('Basic details')}</p>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label htmlFor="sell-field-3" className="block text-sm font-medium mb-2" style={{ color: 'var(--m-ink)' }}>{form.category === 'sublease' ? tr('Monthly rent *') : tr('Price *')}</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--m-muted)]">$</span>
                        <input id="sell-field-3"
                          type="number"
                          required
                          min="0"
                          step="1"
                          value={form.price}
                          onChange={(e) => setForm({ ...form, price: e.target.value })}
                          placeholder="0"
                          className="ui-input pl-7"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="sell-field-4" className="block text-sm font-medium mb-2" style={{ color: 'var(--m-ink)' }}>{tr('Category *')}</label>
                      <select id="sell-field-4"
                        value={form.category}
                        onChange={(e) => {
                          const category = e.target.value as Category
                          // A sublease is at an apartment, not a campus building.
                          setForm({ ...form, category, pickupZone: category === 'sublease' ? 'custom' : form.pickupZone })
                        }}
                        className="ui-input"
                      >
                        {(Object.keys(CATEGORY_LABELS) as Category[]).map((cat) => (
                          <option key={cat} value={cat}>
                            {tr(CATEGORY_LABELS[cat])}
                          </option>
                        ))}
                      </select>
                    </div>

                    {form.category === 'sublease' ? null : (<div>
                      <label htmlFor="sell-field-5" className="block text-sm font-medium mb-2" style={{ color: 'var(--m-ink)' }}>{tr('Condition *')}</label>
                      <select id="sell-field-5"
                        value={form.condition}
                        onChange={(e) => setForm({ ...form, condition: e.target.value as Condition })}
                        className="ui-input"
                      >
                        {(Object.keys(CONDITION_LABELS) as Condition[]).map((cond) => (
                          <option key={cond} value={cond}>
                            {tr(CONDITION_LABELS[cond])}
                          </option>
                        ))}
                      </select>
                    </div>)}
                  </div>
                </div>

                <div>
                  <label htmlFor="sell-field-6" className="block text-sm font-medium mb-2" style={{ color: 'var(--m-ink)' }}>{tr('Description *')}</label>
                  {form.category === 'sublease' ? <p className="mb-2 text-sm text-[var(--m-muted)]">{t('sublease.hint')}</p> : null}
                  <textarea id="sell-field-6"
                    required
                    rows={5}
                    maxLength={3000}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder={form.category === 'sublease' ? tr('Move-in and move-out dates, utilities, furnished or not, roommates.') : tr('Condition details, what is included, and best pickup time.')}
                    className="ui-input resize-none"
                  />
                  <p className="mt-1 text-right text-xs" style={{ color: 'var(--m-muted)' }}>{form.description.length}/3000</p>
                </div>

                {form.category === 'textbooks' ? (
                  <div className="rounded-xl bg-[var(--m-soft)] p-3 sm:p-4">
                    <p className="text-sm font-medium mb-3" style={{ color: 'var(--m-ink)' }}>{tr('Course material details (optional)')}</p>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="sell-field-7" className="block text-sm font-medium mb-2" style={{ color: 'var(--m-ink)' }}>{tr('Course code')}</label>
                        <input id="sell-field-7"
                          type="text"
                          value={form.courseCode}
                          onChange={(e) => setForm({ ...form, courseCode: e.target.value })}
                          placeholder="e.g. CS 112"
                          className="ui-input"
                        />
                      </div>
                      <div>
                        <label htmlFor="sell-field-8" className="block text-sm font-medium mb-2" style={{ color: 'var(--m-ink)' }}>{tr('Professor')}</label>
                        <input id="sell-field-8"
                          type="text"
                          value={form.professorName}
                          onChange={(e) => setForm({ ...form, professorName: e.target.value })}
                          placeholder="e.g. Prof. Kim"
                          className="ui-input"
                        />
                      </div>
                      <div>
                        <label htmlFor="sell-field-9" className="block text-sm font-medium mb-2" style={{ color: 'var(--m-ink)' }}>{tr('Edition')}</label>
                        <input id="sell-field-9"
                          type="text"
                          value={form.edition}
                          onChange={(e) => setForm({ ...form, edition: e.target.value })}
                          placeholder={tr('e.g. 8th edition')}
                          className="ui-input"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="sell-field-10" className="block text-sm font-medium mb-2" style={{ color: 'var(--m-ink)' }}>{tr('Bundle notes')}</label>
                        <input id="sell-field-10"
                          type="text"
                          value={form.bundleNotes}
                          onChange={(e) => setForm({ ...form, bundleNotes: e.target.value })}
                          placeholder={tr('e.g. Includes workbook + formula sheet')}
                          className="ui-input"
                        />
                      </div>
                    </div>
                  </div>
                ) : null}

                {/* Advanced / optional fields — collapsed by default */}
                <div>
                  <button
                    type="button"
                    onClick={() => setShowAdvanced(v => !v)}
                    className="flex items-center gap-1.5 text-[13px] font-medium"
                    style={{ color: 'var(--m-muted)', background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 transition-transform" style={{ transform: showAdvanced ? 'rotate(180deg)' : 'none' }} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m6 9 6 6 6-6"/></svg>
                    {showAdvanced ? tr('Hide') : tr('Show')}{tr(' advanced options (tags)')}</button>
                  {showAdvanced && (
                    <div className="mt-3">
                      <label htmlFor="sell-field-11" className="block text-sm font-medium mb-2" style={{ color: 'var(--m-ink)' }}>{tr('Tags (optional)')}</label>
                      <input id="sell-field-11"
                        type="text"
                        value={form.tags}
                        onChange={(e) => setForm({ ...form, tags: e.target.value })}
                        placeholder={tr('exam prep, move-out, pickup today')}
                        className="ui-input"
                      />
                      <p className="mt-1 text-xs" style={{ color: 'var(--m-muted)' }}>{tr('Comma-separated. Up to 5 tags.')}</p>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Section 4: Pickup zone */}
            <section className="rounded-[var(--r-lg)] border bg-white p-6" style={{ borderColor: 'var(--m-line)' }}>
              <div className="mb-4 flex items-center gap-2">
                <span
                  className="grid h-6 w-6 place-items-center rounded-full font-mono-label text-[10px] font-bold text-white"
                  style={{ background: 'var(--m-ink)' }}
                >
                  4
                </span>
                <p className="font-display text-display-xs font-black">{tr('Pickup zone')}</p>
              </div>

              <div className="space-y-4">
                <div className="rounded-xl bg-[var(--m-soft)] p-3 sm:p-4">
                  <p className="text-sm font-medium mb-3" style={{ color: 'var(--m-ink)' }}>{tr('Pickup setup')}</p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="sell-field-12" className="block text-sm font-medium mb-2" style={{ color: 'var(--m-ink)' }}>{tr('Campus *')}</label>
                      <select id="sell-field-12"
                        value={form.campusLocation}
                        onChange={(e) => {
                          const campus = e.target.value as CampusLocation
                          setForm({ ...form, campusLocation: campus, pickupZone: zoneFor(campus, form.pickupZone) })
                        }}
                        className="ui-input"
                      >
                        {(Object.keys(LOCATION_LABELS) as CampusLocation[]).map((loc) => (
                          <option key={loc} value={loc}>
                            {tr(LOCATION_LABELS[loc])}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="sell-field-13" className="block text-sm font-medium mb-2" style={{ color: 'var(--m-ink)' }}>{form.category === 'sublease' ? tr('Location *') : tr('Building *')}</label>
                      <select id="sell-field-13"
                        value={form.pickupZone}
                        onChange={(e) => setForm({ ...form, pickupZone: e.target.value as PickupZone })}
                        className="ui-input"
                      >
                        {CAMPUS_ZONE_MAP[form.campusLocation].map((zone) => (
                          <option key={zone} value={zone}>
                            {tr(PICKUP_ZONE_LABELS[zone])}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="sell-field-14" className="block text-sm font-medium mb-2" style={{ color: 'var(--m-ink)' }}>{form.pickupZone === 'custom' ? (form.category === 'sublease' ? tr('Apartment or complex *') : tr('Your pickup place *')) : form.category === 'sublease' ? tr('Neighborhood *') : tr('Pickup notes *')}</label>
                  <textarea id="sell-field-14"
                    required
                    rows={3}
                    maxLength={300}
                    value={form.pickupNotes}
                    onChange={(e) => setForm({ ...form, pickupNotes: e.target.value })}
                    placeholder={form.category === 'sublease' ? tr('Neighborhood or complex, not your unit number') : form.pickupZone === 'custom' ? tr('e.g. Starbucks on University Drive, weekdays after 5pm') : tr('e.g. Johnson Center lobby near the info desk, weekdays after 2pm')}
                    className="ui-input resize-none"
                  />
                  <p className="mt-1 text-right text-xs" style={{ color: 'var(--m-muted)' }}>{form.pickupNotes.length}/300</p>
                </div>
              </div>
            </section>

            {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{tr(error)}</p> : null}

            {/* Desktop/tablet submit row — hidden on mobile in favor of the sticky bar below */}
            <div className="hidden gap-3 sm:flex">
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-14 rounded-2xl text-white font-bold text-[15px] flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-60"
                style={{ background: 'var(--m-pop)' }}
              >
                {submitting ? tr('Posting…') : tr('Post listing →')}
              </button>
              <a href="/my-listings" className="ui-btn-secondary">{tr('Cancel')}</a>
            </div>

            {/* Mobile-only spacer so content isn't hidden behind the sticky submit bar */}
            <div className="h-20 sm:hidden" />
          </form>

          {/* Mobile-only sticky submit bar, above the bottom tab bar */}
          <div
            className="fixed inset-x-0 bottom-[60px] z-30 border-t bg-white/95 px-4 py-3 backdrop-blur-xl sm:hidden"
            style={{ borderColor: 'var(--m-line)', paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            <div className="flex gap-3">
              <button
                type="submit"
                form="sell-form"
                disabled={submitting}
                className="w-full h-12 rounded-2xl text-white font-bold text-[15px] flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-60"
                style={{ background: 'var(--m-pop)' }}
              >
                {submitting ? tr('Posting…') : tr('Post listing →')}
              </button>
              <a href="/my-listings" className="ui-btn-secondary flex items-center">{tr('Cancel')}</a>
            </div>
          </div>
        </div>

        <div className="hidden lg:block">
          <div className="sticky top-[88px]">
            <p className="font-mono-label text-[10px] uppercase tracking-[0.18em] mb-3" style={{ color: 'var(--m-muted)' }}>{tr('Live preview')}</p>
            <div className="rounded-[var(--r-lg)] border bg-white p-4" style={{ borderColor: 'var(--m-line)' }}>
              <div className="relative aspect-square overflow-hidden rounded-xl bg-[var(--m-soft)]">
                {imagePreviews[coverIndex] ? (
                  <Image src={imagePreviews[coverIndex]} alt={tr('Listing preview')} fill className="object-cover" unoptimized />
                ) : null}
              </div>
              <p className="font-display font-black text-[26px] mt-3 tabular-nums" style={{ color: form.price ? 'var(--m-ink)' : 'var(--m-muted)' }}>
                {form.price ? tr(formatPrice(form.price, form.category)) : '—'}
              </p>
              <p className="text-[13px] font-semibold mt-1 line-clamp-2 min-h-[2.4em]" style={{ color: form.title ? 'var(--m-ink)' : 'var(--m-muted)' }}>
                {form.title || tr('Your title shows here')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
