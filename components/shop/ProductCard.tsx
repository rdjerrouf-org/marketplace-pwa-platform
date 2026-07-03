'use client'

import { useState, useEffect } from 'react'
import { Heart, Plus, Minus } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { FrontendProduct, getDisplayName, getDisplayDescription, formatPrice } from '@/lib/utils/product'
import { useCartStore } from '@/lib/stores/cart'
import { addToCart } from '@/app/actions/cart'

interface ProductCardProps {
  product: FrontendProduct
  locale?: 'fr' | 'ar'
  gradientIndex?: number
  tenantId?: string
  tenantSlug?: string
}

export function ProductCard({ product, locale = 'fr', gradientIndex = 0, tenantId, tenantSlug }: ProductCardProps) {
  const name = getDisplayName(product, locale)
  const description = getDisplayDescription(product, locale)
  const isRTL = locale === 'ar'

  const { addItem, getItemQuantity, updateQuantity } = useCartStore()
  const quantity = getItemQuantity(product.id)

  // Fix hydration mismatch by only showing cart state after mount
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
  }, [])

  const handleAddToCart = async () => {
    console.log('🛍️ ProductCard: Add to cart clicked', {
      productId: product.id,
      productName: name,
      price: product.salePrice || product.price,
      tenantId,
      isAvailable: product.isAvailable
    })

    if (tenantId && product.isAvailable) {
      // Add to client-side store first (for immediate UI feedback)
      addItem(product, tenantId, 1)
      console.log('✅ ProductCard: Item added to cart successfully (client-side)')

      // Sync with database (authenticated users only)
      try {
        const result = await addToCart({
          product_id: product.id,
          tenant_id: tenantId,
          quantity: 1
        })

        if (result.success) {
          console.log('✅ ProductCard: Item synced to database')
        } else {
          console.log('ℹ️ ProductCard: Database sync skipped (user may not be logged in):', result.error)
        }
      } catch (error) {
        console.warn('⚠️ ProductCard: Database sync failed (user may not be logged in):', error)
      }
    } else {
      console.warn('⚠️ ProductCard: Cannot add to cart', {
        hasTenantId: !!tenantId,
        isAvailable: product.isAvailable
      })
    }
  }

  const handleQuantityChange = async (newQuantity: number) => {
    console.log('🛍️ ProductCard: Quantity change requested', {
      productId: product.id,
      productName: name,
      oldQuantity: quantity,
      newQuantity
    })

    // Update client-side store immediately
    if (newQuantity <= 0) {
      console.log('🛍️ ProductCard: Removing item (quantity 0)')
      updateQuantity(product.id, 0)
    } else {
      updateQuantity(product.id, newQuantity)
      console.log('✅ ProductCard: Quantity updated (client-side)')
    }

    // Note: For quantity updates, we'd need the cart_item.id from the database
    // This is a limitation - we'll sync on checkout instead
    // The database sync will happen when user proceeds to checkout
  }

  // Product emoji mapping
  const getProductEmoji = (productName: string): string => {
    const name = productName.toLowerCase()

    // Bread & Bakery
    if (name.includes('bread') || name.includes('خبز')) return '🍞'
    if (name.includes('croissant') || name.includes('كرواسون')) return '🥐'

    // Dairy & Eggs
    if (name.includes('milk') || name.includes('حليب') || name.includes('lait')) return '🥛'
    if (name.includes('yogurt') || name.includes('زبادي') || name.includes('yaourt')) return '🥛'
    if (name.includes('egg') || name.includes('بيض') || name.includes('œuf')) return '🥚'
    if (name.includes('cheese') || name.includes('جبن') || name.includes('fromage')) return '🧀'

    // Fruits
    if (name.includes('apple') || name.includes('تفاح') || name.includes('pomme')) return '🍎'
    if (name.includes('banana') || name.includes('موز') || name.includes('banane')) return '🍌'
    if (name.includes('orange') || name.includes('برتقال')) return '🍊'
    if (name.includes('grape') || name.includes('عنب') || name.includes('raisin')) return '🍇'
    if (name.includes('strawberry') || name.includes('فراولة') || name.includes('fraise')) return '🍓'
    if (name.includes('watermelon') || name.includes('بطيخ') || name.includes('pastèque')) return '🍉'

    // Vegetables
    if (name.includes('tomato') || name.includes('طماطم') || name.includes('tomate')) return '🍅'
    if (name.includes('carrot') || name.includes('جزر') || name.includes('carotte')) return '🥕'
    if (name.includes('lettuce') || name.includes('خس') || name.includes('laitue')) return '🥬'
    if (name.includes('potato') || name.includes('بطاطس') || name.includes('pomme de terre')) return '🥔'
    if (name.includes('onion') || name.includes('بصل') || name.includes('oignon')) return '🧅'

    // Meat & Poultry
    if (name.includes('chicken') || name.includes('دجاج') || name.includes('poulet')) return '🍗'
    if (name.includes('beef') || name.includes('لحم') || name.includes('bœuf')) return '🥩'
    if (name.includes('fish') || name.includes('سمك') || name.includes('poisson')) return '🐟'

    // Beverages
    if (name.includes('water') || name.includes('مياه') || name.includes('eau')) return '💧'
    if (name.includes('juice') || name.includes('عصير') || name.includes('jus')) return '🧃'
    if (name.includes('tea') || name.includes('شاي') || name.includes('thé')) return '🍵'
    if (name.includes('coffee') || name.includes('قهوة') || name.includes('café')) return '☕'

    // Default
    return '🛒'
  }

  // Gradient colors for product cards - softer, more modern palettes
  const gradientConfigs = [
    { bg: 'bg-gradient-to-br from-yellow-200 to-yellow-300', text: 'text-yellow-900' },
    { bg: 'bg-gradient-to-br from-blue-200 to-blue-300', text: 'text-blue-900' },
    { bg: 'bg-gradient-to-br from-red-200 to-orange-300', text: 'text-red-900' },
    { bg: 'bg-gradient-to-br from-green-200 to-emerald-300', text: 'text-green-900' },
    { bg: 'bg-gradient-to-br from-purple-200 to-pink-300', text: 'text-purple-900' },
    { bg: 'bg-gradient-to-br from-indigo-200 to-blue-300', text: 'text-indigo-900' },
  ]

  const gradientConfig = gradientConfigs[gradientIndex % gradientConfigs.length]
  const emoji = getProductEmoji(name)

  // Calculate discount percentage
  const discountPercentage = product.salePrice
    ? Math.round(((product.price - product.salePrice) / product.price) * 100)
    : 0

  return (
    <div className={`bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden group ${isRTL ? 'text-right' : 'text-left'}`}>
      {/* Product Image/Emoji Section */}
      <div className={`h-48 ${gradientConfig.bg} relative overflow-hidden`}>
        {/* Large Emoji Icon */}
        <div className="w-full h-full flex items-center justify-center">
          <span className="text-8xl group-hover:scale-110 transition-transform duration-300">
            {emoji}
          </span>
        </div>

        {/* Wishlist button */}
        <button
          className={`absolute top-3 ${isRTL ? 'left-3' : 'right-3'} p-2 bg-white hover:bg-white rounded-full transition-colors shadow-md`}
          aria-label={locale === 'ar' ? 'إضافة للمفضلة' : 'Ajouter aux favoris'}
        >
          <Heart className="w-4 h-4 text-gray-600 hover:text-red-500 transition-colors" />
        </button>

        {/* Sale badge with percentage */}
        {product.salePrice && discountPercentage > 0 && (
          <div className={`absolute top-3 ${isRTL ? 'right-3' : 'left-3'} bg-red-500 text-white text-xs px-3 py-1.5 rounded-full font-bold shadow-lg`}>
            {locale === 'ar' ? `خصم ${discountPercentage}%` : `${discountPercentage}% OFF`}
          </div>
        )}

        {/* New/Featured badge */}
        {!product.salePrice && product.isAvailable && gradientIndex === 0 && (
          <div className={`absolute top-3 ${isRTL ? 'right-3' : 'left-3'} bg-green-500 text-white text-xs px-3 py-1.5 rounded-full font-bold shadow-lg`}>
            {locale === 'ar' ? 'جديد' : 'Nouveau'}
          </div>
        )}

        {/* Stock indicator */}
        {!product.isAvailable && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center backdrop-blur-sm">
            <span className="bg-red-500 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg">
              {locale === 'ar' ? 'غير متوفر' : 'Rupture de stock'}
            </span>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="p-4">
        {/* Clickable product info section */}
        {tenantSlug ? (
          <Link href={`/stores/${tenantSlug}/product/${product.id}?locale=${locale}`} className="block">
            <h3 className={`font-semibold text-gray-900 mb-2 line-clamp-2 hover:text-blue-600 transition-colors ${isRTL ? 'text-right' : 'text-left'}`}>
              {name}
            </h3>

            {description && (
              <p className={`text-sm text-gray-600 mb-3 line-clamp-2 ${isRTL ? 'text-right' : 'text-left'}`}>
                {description}
              </p>
            )}
          </Link>
        ) : (
          <>
            <h3 className={`font-semibold text-gray-900 mb-2 line-clamp-2 ${isRTL ? 'text-right' : 'text-left'}`}>
              {name}
            </h3>

            {description && (
              <p className={`text-sm text-gray-600 mb-3 line-clamp-2 ${isRTL ? 'text-right' : 'text-left'}`}>
                {description}
              </p>
            )}
          </>
        )}

        {/* Price and unit */}
        <div className="mb-4">
          <div className={`flex items-baseline gap-2 ${isRTL ? 'flex-row-reverse justify-end' : ''}`}>
            {product.salePrice ? (
              <>
                <span className={`text-2xl font-bold ${gradientConfig.text.replace('900', '700')}`}>
                  {formatPrice(product.salePrice)}
                </span>
                <span className="text-sm text-gray-400 line-through">
                  {formatPrice(product.price)}
                </span>
              </>
            ) : (
              <span className={`text-2xl font-bold ${gradientConfig.text.replace('900', '700')}`}>
                {formatPrice(product.price)}
              </span>
            )}
          </div>
          <p className={`text-xs text-gray-500 mt-1 ${isRTL ? 'text-right' : 'text-left'}`}>
            {locale === 'ar'
              ? `${product.description || 'منتج عالي الجودة من المزارع المحلية'}`
              : `${product.description || 'Produit de qualité supérieure des fermes locales'}`
            }
          </p>
        </div>

        {/* Add to cart button or quantity controls */}
        {product.hasVariants && tenantSlug ? (
          /* Products with variants (sizes/colors) can't be quick-added — send the
             shopper to the product page to choose options. */
          <Link
            href={`/stores/${tenantSlug}/product/${product.id}?locale=${locale}`}
            className="block w-full py-3 px-4 rounded-xl font-bold text-center bg-green-600 hover:bg-green-700 text-white transition-all duration-200 hover:shadow-lg"
          >
            {locale === 'ar' ? 'اختر الخيارات' : 'Choisir les options'}
          </Link>
        ) : isMounted && quantity > 0 ? (
          <div className={`flex items-center justify-between bg-green-50 border-2 border-green-600 rounded-xl p-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
            <button
              onClick={() => handleQuantityChange(quantity - 1)}
              className="p-2 hover:bg-green-100 rounded-full transition-colors"
            >
              <Minus className="w-5 h-5 text-green-600" />
            </button>
            <span className="font-bold text-green-700 min-w-[3rem] text-center text-lg">
              {quantity}
            </span>
            <button
              onClick={() => handleQuantityChange(quantity + 1)}
              disabled={!product.isAvailable}
              className="p-2 hover:bg-green-100 rounded-full transition-colors disabled:opacity-50"
            >
              <Plus className="w-5 h-5 text-green-600" />
            </button>
          </div>
        ) : (
          <button
            onClick={handleAddToCart}
            disabled={!product.isAvailable || !tenantId}
            className={`w-full py-3 px-4 rounded-xl font-bold transition-all duration-200 ${
              product.isAvailable && tenantId
                ? 'bg-green-600 hover:bg-green-700 text-white hover:shadow-lg transform hover:scale-[1.02]'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            <div className={`flex items-center justify-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
              <Plus className="w-5 h-5" />
              <span>
                {product.isAvailable
                  ? (locale === 'ar' ? 'أضف للسلة' : 'Ajouter au panier')
                  : (locale === 'ar' ? 'غير متوفر' : 'Non disponible')
                }
              </span>
            </div>
          </button>
        )}
      </div>
    </div>
  )
}
