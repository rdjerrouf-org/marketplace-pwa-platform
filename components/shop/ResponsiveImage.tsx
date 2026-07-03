'use client'

/**
 * ResponsiveImage — optimized image loading for the storefront.
 *
 * Ported/adapted from the marketdz pipeline. Renders our pre-compressed WebP
 * variants with a responsive srcSet so the browser fetches the smallest image
 * that fits the layout — the main egress/bandwidth win on slow mobile networks.
 *
 * DESIGN NOTE: uses a native <img> (not next/image) on purpose. Our images are
 * ALREADY optimized (client-side WebP variants), so routing them through Next's
 * /_next/image optimizer would re-process them and add cost/latency for no gain.
 * Native srcSet + loading="lazy" serves the stored variants directly.
 */

import React, { useState, useRef, useEffect } from 'react'
import { getResponsiveImageUrls, type ImageVariantUrls } from '@/lib/utils/image'

interface ResponsiveImageProps {
  src: string
  alt: string
  variants?: ImageVariantUrls
  className?: string
  sizes?: string
  priority?: boolean          // eager-load above-the-fold images
}

export function ResponsiveImage({
  src,
  alt,
  variants,
  className = '',
  sizes = '(max-width: 640px) 300px, (max-width: 1024px) 800px, 1200px',
  priority = false,
}: ResponsiveImageProps) {
  const [loaded, setLoaded] = useState(false)
  const [errored, setErrored] = useState(false)
  const imgRef = useRef<HTMLImageElement>(null)

  const { src: responsiveSrc, srcSet } = getResponsiveImageUrls(src, variants)

  // If the image is already complete before React attaches onLoad (cached/instant
  // loads during hydration), the onLoad event never fires — reveal it here.
  useEffect(() => {
    const el = imgRef.current
    if (el && el.complete && el.naturalWidth > 0) setLoaded(true)
  }, [responsiveSrc])

  // Graceful fallback when an image fails to load
  if (errored) {
    return (
      <div className={`bg-gray-100 flex items-center justify-center text-gray-400 ${className}`}>
        <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
          <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
        </svg>
        <span className="sr-only">{alt}</span>
      </div>
    )
  }

  return (
    <div className="relative w-full h-full">
      {/* Shimmer placeholder while the image loads */}
      {!loaded && <div className={`absolute inset-0 bg-gray-200 animate-pulse ${className}`} />}
      {/* eslint-disable-next-line @next/next/no-img-element -- intentional: serving pre-optimized variants directly */}
      <img
        ref={imgRef}
        src={responsiveSrc}
        srcSet={srcSet}
        sizes={srcSet ? sizes : undefined}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setErrored(true)}
        className={`relative ${className}`}
      />
    </div>
  )
}
