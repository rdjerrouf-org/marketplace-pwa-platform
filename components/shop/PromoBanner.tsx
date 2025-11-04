'use client'

import Image from 'next/image'
import Link from 'next/link'
import { FrontendProduct, getDisplayName, formatPrice } from '@/lib/utils/product'

interface PromoBannerProps {
  product: FrontendProduct
  locale?: 'fr' | 'ar'
  tenantSlug: string
  variant?: 'primary' | 'secondary'
}

export function PromoBanner({ product, locale = 'fr', tenantSlug, variant = 'primary' }: PromoBannerProps) {
  const name = getDisplayName(product, locale)
  const isRTL = locale === 'ar'
  
  const gradients = {
    primary: 'from-blue-500 to-blue-600',
    secondary: 'from-orange-400 to-orange-500'
  }

  const discount = product.salePrice 
    ? Math.round(((product.price - product.salePrice) / product.price) * 100)
    : 0

  return (
    <Link href={`/stores/${tenantSlug}/product/${product.id}?locale=${locale}`}>
      <div className={`relative bg-gradient-to-br ${gradients[variant]} rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer h-32 group`}>
        <div className={`flex items-center justify-between h-full p-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
          {/* Left side - Text content */}
          <div className={`flex-1 z-10 ${isRTL ? 'text-right' : 'text-left'}`}>
            {discount > 0 && (
              <div className="inline-block bg-white/90 text-orange-600 text-xs font-bold px-2 py-1 rounded-full mb-2">
                {discount}% {locale === 'ar' ? 'خصم' : 'OFF'}
              </div>
            )}
            <h3 className="text-white font-bold text-lg mb-1 line-clamp-1">
              {name}
            </h3>
            <p className="text-white/90 text-sm mb-2">
              {product.salePrice ? (
                <>
                  <span className="text-xl font-bold">{formatPrice(product.salePrice)}</span>
                  <span className="text-sm line-through ml-2 opacity-75">{formatPrice(product.price)}</span>
                </>
              ) : (
                <span className="text-xl font-bold">{formatPrice(product.price)}</span>
              )}
            </p>
          </div>

          {/* Right side - Product image */}
          {product.imageUrl && (
            <div className="relative w-24 h-24 flex-shrink-0">
              <div className="absolute inset-0 bg-white/20 rounded-full blur-xl"></div>
              <Image
                src={product.imageUrl}
                alt={name}
                fill
                className="object-contain drop-shadow-lg group-hover:scale-110 transition-transform duration-300"
                sizes="96px"
              />
            </div>
          )}
        </div>

        {/* Decorative circles */}
        <div className="absolute -bottom-8 -right-8 w-32 h-32 bg-white/10 rounded-full"></div>
        <div className="absolute -top-8 -left-8 w-32 h-32 bg-white/10 rounded-full"></div>
      </div>
    </Link>
  )
}
