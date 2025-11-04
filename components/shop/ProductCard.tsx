'use client'

import { ShoppingCart, Heart, Plus, Minus, Star, Clock } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { FrontendProduct, getDisplayName, getDisplayDescription, formatPrice } from '@/lib/utils/product'
import { useCartStore } from '@/lib/stores/cart'

interface ProductCardProps {
  product: FrontendProduct
  locale?: 'fr' | 'ar'
  gradientIndex?: number
  tenantId?: string
  tenantSlug?: string
  showDeliveryInfo?: boolean
}

export function ProductCard({ product, locale = 'fr', gradientIndex = 0, tenantId, tenantSlug, showDeliveryInfo = true }: ProductCardProps) {
  const name = getDisplayName(product, locale)
  const description = getDisplayDescription(product, locale)
  const isRTL = locale === 'ar'

  const { addItem, getItemQuantity, updateQuantity } = useCartStore()
  const quantity = getItemQuantity(product.id)

  const handleAddToCart = () => {
    if (tenantId && product.isAvailable) {
      addItem(product, tenantId, 1)
    }
  }

  const handleQuantityChange = (newQuantity: number) => {
    if (newQuantity <= 0) {
      updateQuantity(product.id, 0)
    } else {
      updateQuantity(product.id, newQuantity)
    }
  }

  // Calculate discount percentage
  const discount = product.salePrice 
    ? Math.round(((product.price - product.salePrice) / product.price) * 100)
    : 0

  // Mock rating - in production, this would come from the product data
  const rating = 4.5
  const deliveryTime = '3 Days' // Mock delivery time

  return (
    <div className={`bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden group border border-gray-100 ${isRTL ? 'text-right' : 'text-left'}`}>
      {/* Product Image */}
      <div className="relative h-40 bg-gray-50 overflow-hidden">
        {product.imageUrl ? (
          <div className="relative w-full h-full p-4">
            <Image
              src={product.imageUrl}
              alt={name}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 300px"
              className="object-contain group-hover:scale-110 transition-transform duration-300"
              priority={gradientIndex < 4}
              quality={85}
            />
          </div>
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center">
              <ShoppingCart className="w-8 h-8 text-gray-400" />
            </div>
          </div>
        )}

        {/* Badges Container */}
        <div className={`absolute top-2 ${isRTL ? 'right-2' : 'left-2'} flex flex-col gap-1`}>
          {/* Sale badge */}
          {product.salePrice && (
            <div className="bg-red-500 text-white text-xs px-2 py-1 rounded-md font-bold shadow-md">
              {discount}% {locale === 'ar' ? 'خصم' : 'OFF'}
            </div>
          )}
          {/* Premium badge - show if product has high stock */}
          {product.stock > 50 && (
            <div className="bg-orange-500 text-white text-xs px-2 py-1 rounded-md font-bold shadow-md">
              {locale === 'ar' ? 'مميز' : 'Premium'}
            </div>
          )}
        </div>

        {/* Stock indicator overlay */}
        {!product.isAvailable && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-sm">
            <div className="bg-white text-gray-800 px-4 py-2 rounded-lg text-sm font-semibold shadow-lg">
              {locale === 'ar' ? 'نفذت الكمية' : 'OUT OF STOCK'}
            </div>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="p-4">
        {/* Clickable product info section */}
        {tenantSlug ? (
          <Link href={`/stores/${tenantSlug}/product/${product.id}?locale=${locale}`} className="block">
            <h3 className={`font-semibold text-gray-900 mb-1 line-clamp-2 hover:text-orange-600 transition-colors ${isRTL ? 'text-right' : 'text-left'}`}>
              {name}
            </h3>
          </Link>
        ) : (
          <h3 className={`font-semibold text-gray-900 mb-1 line-clamp-2 ${isRTL ? 'text-right' : 'text-left'}`}>
            {name}
          </h3>
        )}

        {/* Rating and delivery info */}
        {showDeliveryInfo && (
          <div className={`flex items-center gap-3 mb-2 text-xs ${isRTL ? 'flex-row-reverse' : ''}`}>
            <div className={`flex items-center gap-1 ${isRTL ? 'flex-row-reverse' : ''}`}>
              <Star className="w-3 h-3 fill-orange-400 text-orange-400" />
              <span className="text-gray-700 font-medium">{rating}</span>
            </div>
            <div className={`flex items-center gap-1 text-gray-500 ${isRTL ? 'flex-row-reverse' : ''}`}>
              <Clock className="w-3 h-3" />
              <span>{deliveryTime}</span>
            </div>
          </div>
        )}

        {/* Unit info */}
        <p className={`text-xs text-gray-500 mb-3 ${isRTL ? 'text-right' : 'text-left'}`}>
          {locale === 'ar' ? 'عادي' : 'Regular'} • {locale === 'ar' ? 'متوفر' : 'In Stock'} • {product.unit}
        </p>

        {/* Price and Add button row */}
        <div className={`flex items-center justify-between gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
          {/* Price */}
          <div className={isRTL ? 'text-right' : 'text-left'}>
            {product.salePrice ? (
              <>
                <div className="text-xl font-bold text-gray-900">
                  {formatPrice(product.salePrice)}
                </div>
                <div className="text-xs text-gray-400 line-through">
                  {formatPrice(product.price)}
                </div>
              </>
            ) : (
              <div className="text-xl font-bold text-gray-900">
                {formatPrice(product.price)}
              </div>
            )}
          </div>

          {/* Add to cart button or quantity controls */}
          {quantity > 0 ? (
            <div className={`flex items-center gap-2 bg-orange-50 border border-orange-500 rounded-lg px-2 py-1 ${isRTL ? 'flex-row-reverse' : ''}`}>
              <button
                onClick={() => handleQuantityChange(quantity - 1)}
                className="p-1 hover:bg-orange-100 rounded-full transition-colors"
                aria-label={locale === 'ar' ? 'إنقاص الكمية' : 'Diminuer la quantité'}
              >
                <Minus className="w-4 h-4 text-orange-600" />
              </button>
              <span className="font-bold text-orange-700 min-w-[1.5rem] text-center">
                {quantity}
              </span>
              <button
                onClick={() => handleQuantityChange(quantity + 1)}
                disabled={!product.isAvailable}
                className="p-1 hover:bg-orange-100 rounded-full transition-colors disabled:opacity-50"
                aria-label={locale === 'ar' ? 'زيادة الكمية' : 'Augmenter la quantité'}
              >
                <Plus className="w-4 h-4 text-orange-600" />
              </button>
            </div>
          ) : (
            <button
              onClick={handleAddToCart}
              disabled={!product.isAvailable || !tenantId}
              className={`rounded-full p-3 transition-all duration-200 shadow-md ${
                product.isAvailable && tenantId
                  ? 'bg-orange-500 hover:bg-orange-600 text-white hover:shadow-lg hover:scale-110'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
              aria-label={locale === 'ar' ? 'إضافة للسلة' : 'Ajouter au panier'}
            >
              {product.isAvailable && tenantId ? (
                <Plus className="w-5 h-5" />
              ) : (
                <span className="text-xs px-2">{locale === 'ar' ? 'غير متوفر' : 'NOTIFY'}</span>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
