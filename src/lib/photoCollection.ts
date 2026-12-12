export type PhotoAction =
  | { type: 'move'; from: number; to: number }
  | { type: 'remove'; index: number }

export function applyPhotoAction<T>(items: T[], action: PhotoAction): T[] {
  const images = items.filter(Boolean)

  if (action.type === 'remove') {
    if (action.index < 0 || action.index >= images.length) return images
    return images.filter((_, index) => index !== action.index)
  }

  if (action.from < 0 || action.from >= images.length) return images
  if (action.to < 0 || action.to >= images.length) return images
  if (action.from === action.to) return images

  const next = [...images]
  const [moved] = next.splice(action.from, 1)
  next.splice(action.to, 0, moved)
  return next
}

/**
 * Given a photo collection index and an action applied to that collection,
 * returns where the item at that index ends up afterward. Used to keep a
 * "cover photo" selection pointed at the same photo when other photos are
 * reordered or removed around it — not just when the cover itself moves.
 */
export function adjustIndexForPhotoAction(index: number, action: PhotoAction): number {
  if (action.type === 'remove') {
    // When the tracked index is the one removed, the item that slides into
    // its slot (if any) becomes the new selection — matches how the rest of
    // the array shifts, rather than resetting to the start.
    return index > action.index ? index - 1 : index
  }

  if (action.from === action.to) return index
  if (index === action.from) return action.to
  if (action.from < index && index <= action.to) return index - 1
  if (action.to <= index && index < action.from) return index + 1
  return index
}

export function getCoverImageUrl(imageUrls: string[], requestedCover?: string | null): string | undefined {
  const images = imageUrls.filter(Boolean)
  if (requestedCover && images.includes(requestedCover)) return requestedCover
  return images[0]
}

export function filesToDataUrls(files: File[]): Promise<string[]> {
  return Promise.all(
    files.map(
      (file) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result || ''))
          reader.onerror = () => reject(new Error('Failed to read file'))
          reader.readAsDataURL(file)
        })
    )
  )
}

const MAX_EDGE_PX = 1600

export function fitWithin(width: number, height: number, max: number) {
  const scale = Math.min(1, max / Math.max(width, height))
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

/**
 * Re-encodes a photo through a canvas. Two reasons: the host rejects request
 * bodies over ~4.5MB, and re-encoding drops EXIF metadata (including GPS
 * location) before the photo is stored in a public bucket. Never falls back to
 * the original file, which would leak that metadata.
 */
export async function shrinkImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw new Error(`Could not read "${file.name}". Please use a JPG, PNG, or WebP photo.`)
  })
  const { width, height } = fitWithin(bitmap.width, bitmap.height, MAX_EDGE_PX)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Your browser could not process this photo.')
  // JPEG has no transparency; without a fill, transparent PNG areas turn black.
  context.fillStyle = '#fff'
  context.fillRect(0, 0, width, height)
  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const encode = (quality: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
  let blob = await encode(0.82)
  // Four photos share one request, so keep each under 1MB even for very detailed shots.
  if (blob && blob.size > 1_000_000) blob = await encode(0.6)
  if (!blob) throw new Error('Your browser could not process this photo.')
  return new File([blob], `${file.name.replace(/\.[^.]*$/, '')}.jpg`, { type: 'image/jpeg' })
}

export async function uploadImages(files: File[]): Promise<string[]> {
  const formData = new FormData()
  // One at a time: decoding several full-size photos at once can crash a phone tab.
  for (const file of files) {
    formData.append('files', await shrinkImage(file))
  }
  const res = await fetch('/api/upload', { method: 'POST', body: formData })
  if (!res.ok) {
    const payload = await res.json().catch(() => null)
    throw new Error(payload?.error || 'Image upload failed')
  }
  const data = await res.json()
  return Array.isArray(data?.urls) ? data.urls : []
}
