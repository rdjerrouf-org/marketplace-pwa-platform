/**
 * Image Compression Utility — Client-Side Optimization
 *
 * Ported from the marketdz project's proven pipeline (same Algerian mobile-first
 * market). Compresses/resizes images entirely in the browser with the Canvas API
 * before upload — no server load.
 *
 * WHY:
 * - Algeria's mobile networks are slow/expensive → smaller images load faster
 * - Cuts Supabase storage AND egress (bandwidth is the #1 cost lever)
 * - Keeps the app usable at many-tenant scale
 *
 * STRATEGY (WebP, ~70% smaller than JPEG, with JPEG fallback):
 * - display   : 800x600 @ 80% — product detail pages
 * - thumbnail : 300x300 @ 75% — grid / card views
 *
 * Typical result: 2MB JPEG → ~300KB display / ~50KB thumbnail (60–80% smaller).
 */

export interface CompressionOptions {
  maxWidth?: number
  maxHeight?: number
  quality?: number
  format?: 'webp' | 'jpeg' | 'png'
  maintainAspectRatio?: boolean
}

export interface CompressionResult {
  file: File
  originalSize: number
  compressedSize: number
  compressionRatio: number
  width: number
  height: number
  format: string
}

/** Presets tuned for this catalog's images. */
export const IMAGE_PRESETS = {
  // Product detail image
  display: { maxWidth: 800, maxHeight: 600, quality: 0.8, format: 'webp' as const },
  // Grid / card thumbnail
  thumbnail: { maxWidth: 300, maxHeight: 300, quality: 0.75, format: 'webp' as const },
}

// Detect WebP support (fall back to JPEG on old browsers)
function supportsWebP(): Promise<boolean> {
  return new Promise((resolve) => {
    const webP = new Image()
    webP.onload = webP.onerror = () => resolve(webP.height === 2)
    webP.src =
      'data:image/webp;base64,UklGRjoAAABXRUJQVlA4IC4AAACyAgCdASoCAAIALmk0mk0iIiIiIgBoSygABc6WWgAA/veff/0PP8bA//LwYAAA'
  })
}

// Load an image File into an HTMLImageElement
function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = URL.createObjectURL(file)
  })
}

// Scale down within max bounds while preserving aspect ratio
function calculateDimensions(
  originalWidth: number,
  originalHeight: number,
  maxWidth: number,
  maxHeight: number
): { width: number; height: number } {
  let { width, height } = { width: originalWidth, height: originalHeight }
  if (width > maxWidth) {
    height = (height * maxWidth) / width
    width = maxWidth
  }
  if (height > maxHeight) {
    width = (width * maxHeight) / height
    height = maxHeight
  }
  return { width: Math.round(width), height: Math.round(height) }
}

/**
 * Compress an image using the Canvas API. Runs fully client-side.
 */
export async function compressImage(
  file: File,
  options: CompressionOptions = {}
): Promise<CompressionResult> {
  const {
    maxWidth = 800,
    maxHeight = 600,
    quality = 0.8,
    format = 'webp',
    maintainAspectRatio = true,
  } = options

  const img = await loadImage(file)
  const originalSize = file.size

  const { width, height } = maintainAspectRatio
    ? calculateDimensions(img.width, img.height, maxWidth, maxHeight)
    : { width: maxWidth, height: maxHeight }

  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  canvas.width = width
  canvas.height = height
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, width, height)

  // Free the object URL to avoid leaks
  URL.revokeObjectURL(img.src)

  // Fall back to JPEG when WebP isn't supported
  const outputFormat = format === 'webp' && !(await supportsWebP()) ? 'jpeg' : format
  const mimeType = `image/${outputFormat}`

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, mimeType, quality)
  })
  if (!blob) throw new Error('Failed to compress image')

  const compressedFile = new File(
    [blob],
    file.name.replace(/\.[^/.]+$/, `.${outputFormat}`),
    { type: mimeType }
  )

  const compressedSize = compressedFile.size
  const compressionRatio = Math.round(((originalSize - compressedSize) / originalSize) * 100)

  return { file: compressedFile, originalSize, compressedSize, compressionRatio, width, height, format: outputFormat }
}

/**
 * Generate display + thumbnail variants in parallel (keeps the original too).
 * Used when we want responsive srcSet images. (Wired into upload in a later step.)
 */
export async function generateImageVariants(file: File): Promise<{
  original: File
  display: CompressionResult
  thumbnail: CompressionResult
}> {
  const [display, thumbnail] = await Promise.all([
    compressImage(file, IMAGE_PRESETS.display),
    compressImage(file, IMAGE_PRESETS.thumbnail),
  ])
  return { original: file, display, thumbnail }
}

/** Validate an image before compression. */
export function validateImageFile(file: File): { valid: boolean; error?: string } {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif']
  const maxSize = 50 * 1024 * 1024 // 50MB max original (compressed way down after)
  if (!allowedTypes.includes(file.type.toLowerCase())) {
    return { valid: false, error: 'Only JPEG, PNG, WebP, and AVIF images are supported' }
  }
  if (file.size > maxSize) {
    return { valid: false, error: 'Image file is too large (max 50MB)' }
  }
  return { valid: true }
}

/** Human-readable file size. */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}
