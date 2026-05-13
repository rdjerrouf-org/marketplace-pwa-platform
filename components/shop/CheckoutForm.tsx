'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { createOrder } from '@/app/actions/orders'
import { createCheckoutSession } from '@/app/actions/payments'
import { validatePromotionCode, recordPromotionUsage, type Promotion } from '@/app/actions/promotions'
import { PaymentMethodSelector } from '@/components/shop/PaymentMethodSelector'
import { ShoppingBag, MapPin, User, Phone, Mail, Loader2, Tag, Check, X } from 'lucide-react'

interface CheckoutFormProps {
  tenant: any
  cartItems: any[]
  userProfile: any
  locale: 'fr' | 'ar'
}

const ALGERIA_WILAYAS = [
  '01 - Adrar', '02 - Chlef', '03 - Laghouat', '04 - Oum El Bouaghi', '05 - Batna',
  '06 - Béjaïa', '07 - Biskra', '08 - Béchar', '09 - Blida', '10 - Bouira',
  '11 - Tamanrasset', '12 - Tébessa', '13 - Tlemcen', '14 - Tiaret', '15 - Tizi Ouzou',
  '16 - Alger', '17 - Djelfa', '18 - Jijel', '19 - Sétif', '20 - Saïda',
  '21 - Skikda', '22 - Sidi Bel Abbès', '23 - Annaba', '24 - Guelma', '25 - Constantine',
  '26 - Médéa', '27 - Mostaganem', '28 - M\'Sila', '29 - Mascara', '30 - Ouargla',
  '31 - Oran', '32 - El Bayadh', '33 - Illizi', '34 - Bordj Bou Arréridj', '35 - Boumerdès',
  '36 - El Tarf', '37 - Tindouf', '38 - Tissemsilt', '39 - El Oued', '40 - Khenchela',
  '41 - Souk Ahras', '42 - Tipaza', '43 - Mila', '44 - Aïn Defla', '45 - Naâma',
  '46 - Aïn Témouchent', '47 - Ghardaïa', '48 - Relizane', '49 - Timimoun', '50 - Bordj Badji Mokhtar',
  '51 - Ouled Djellal', '52 - Béni Abbès', '53 - In Salah', '54 - In Guezzam', '55 - Touggourt',
  '56 - Djanet', '57 - El M\'Ghair', '58 - El Menia'
]

export function CheckoutForm({ tenant, cartItems, userProfile, locale }: CheckoutFormProps) {
  const router = useRouter()
  const isRTL = locale === 'ar'
  
  const [formData, setFormData] = useState({
    customer_name: userProfile?.name || '',
    customer_phone: userProfile?.phone || '',
    customer_email: userProfile?.email || '',
    delivery_address: userProfile?.address || '',
    wilaya: userProfile?.wilaya || '',
    commune: userProfile?.commune || '',
    notes: '',
    payment_method: 'cash' as 'cash' | 'card',
  })

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Promotion code state
  const [promotionCode, setPromotionCode] = useState('')
  const [applyingPromotion, setApplyingPromotion] = useState(false)
  const [appliedPromotion, setAppliedPromotion] = useState<Promotion | null>(null)
  const [promotionDiscount, setPromotionDiscount] = useState(0)
  const [promotionError, setPromotionError] = useState<string | null>(null)

  // Calculate totals
  const subtotal = cartItems.reduce((sum, item) => {
    const product = item.products
    return sum + (product.price * item.quantity)
  }, 0)

  const deliveryFee = appliedPromotion?.type === 'free_shipping' ? 0 : (tenant.delivery_fee || 0)
  const discount = promotionDiscount
  const total = Math.max(0, subtotal + deliveryFee - discount)

  const formatPrice = (price: number) => `${price.toFixed(2)} DZD`

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }))
    }
  }

  /**
   * Handle Apply Promotion Code
   */
  const handleApplyPromotion = async () => {
    if (!promotionCode.trim()) return

    setApplyingPromotion(true)
    setPromotionError(null)

    try {
      // Get user ID from userProfile or auth
      const userId = userProfile?.id || ''
      if (!userId) {
        throw new Error('User not authenticated')
      }

      // Prepare cart items for validation
      const items = cartItems.map(item => ({
        product_id: item.products.id,
        quantity: item.quantity,
        price: item.products.price
      }))

      // Validate promotion code
      const result = await validatePromotionCode(
        promotionCode.trim(),
        tenant.id,
        userId,
        subtotal,
        items
      )

      if (result.valid && result.promotion) {
        setAppliedPromotion(result.promotion)
        setPromotionDiscount(result.discount_amount || 0)
        setPromotionError(null)
      } else {
        setPromotionError(result.error || 'Invalid promotion code')
        setAppliedPromotion(null)
        setPromotionDiscount(0)
      }
    } catch (err) {
      setPromotionError(err instanceof Error ? err.message : 'Failed to apply promotion')
      setAppliedPromotion(null)
      setPromotionDiscount(0)
    } finally {
      setApplyingPromotion(false)
    }
  }

  /**
   * Handle Remove Promotion
   */
  const handleRemovePromotion = () => {
    setPromotionCode('')
    setAppliedPromotion(null)
    setPromotionDiscount(0)
    setPromotionError(null)
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.customer_name.trim()) {
      newErrors.customer_name = locale === 'ar' ? 'الاسم مطلوب' : 'Le nom est requis'
    }

    if (!formData.customer_phone.trim()) {
      newErrors.customer_phone = locale === 'ar' ? 'رقم الهاتف مطلوب' : 'Le téléphone est requis'
    } else if (!/^[0-9+\-\s()]{8,}$/.test(formData.customer_phone)) {
      newErrors.customer_phone = locale === 'ar' ? 'رقم هاتف غير صحيح' : 'Numéro de téléphone invalide'
    }

    if (formData.customer_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.customer_email)) {
      newErrors.customer_email = locale === 'ar' ? 'بريد إلكتروني غير صحيح' : 'Email invalide'
    }

    if (!formData.delivery_address.trim()) {
      newErrors.delivery_address = locale === 'ar' ? 'عنوان التوصيل مطلوب' : 'L\'adresse de livraison est requise'
    }

    if (!formData.wilaya) {
      newErrors.wilaya = locale === 'ar' ? 'الولاية مطلوبة' : 'La wilaya est requise'
    }

    if (!formData.commune.trim()) {
      newErrors.commune = locale === 'ar' ? 'البلدية مطلوبة' : 'La commune est requise'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    console.log('🛒 CheckoutForm: Starting order submission...')
    console.log('🛒 CheckoutForm: Cart items count:', cartItems.length)
    console.log('🛒 CheckoutForm: Subtotal:', subtotal, 'DZD')
    console.log('🛒 CheckoutForm: Delivery fee:', deliveryFee, 'DZD')
    console.log('🛒 CheckoutForm: Total:', total, 'DZD')

    if (!validateForm()) {
      console.error('🔴 CheckoutForm: Form validation failed')
      console.error('🔴 CheckoutForm: Validation errors:', errors)
      return
    }

    console.log('🛒 CheckoutForm: Form validation passed')
    console.log('🛒 CheckoutForm: Customer data:', {
      name: formData.customer_name,
      phone: formData.customer_phone,
      email: formData.customer_email,
      wilaya: formData.wilaya,
      commune: formData.commune,
      payment_method: formData.payment_method
    })

    setIsSubmitting(true)

    try {
      const orderData = {
        tenant_id: tenant.id,
        tenant_slug: tenant.slug,
        ...formData,
        promotion_id: appliedPromotion?.id || null,
        discount_amount: promotionDiscount,
      }

      console.log('🛒 CheckoutForm: Calling createOrder action...')
      console.log('🛒 CheckoutForm: Order data:', orderData)
      console.log('🛒 CheckoutForm: Applied promotion:', appliedPromotion?.code, 'Discount:', promotionDiscount)

      const result = await createOrder(orderData)

      console.log('🛒 CheckoutForm: Result received:', result)

      if (result.success) {
        console.log('🟢 CheckoutForm: Order created successfully!')
        console.log('🟢 CheckoutForm: Order ID:', result.order?.id)
        console.log('🟢 CheckoutForm: Order number:', result.order?.order_number)

        // Record promotion usage if promotion was applied
        if (appliedPromotion && promotionDiscount > 0 && result.order?.id) {
          console.log('🎟️ CheckoutForm: Recording promotion usage...')
          const userId = userProfile?.id || ''
          await recordPromotionUsage(
            appliedPromotion.id,
            result.order.id,
            userId,
            tenant.id,
            promotionDiscount,
            subtotal + (appliedPromotion.type === 'free_shipping' ? 0 : deliveryFee),
            total
          )
          console.log('🟢 CheckoutForm: Promotion usage recorded')
        }

        // Check if card payment was selected
        if (formData.payment_method === 'card') {
          console.log('💳 CheckoutForm: Card payment selected, initiating Chargily checkout...')

          // Create Chargily checkout session
          const paymentResult = await createCheckoutSession(result.order!.id)

          if (paymentResult.success && paymentResult.checkout_url) {
            console.log('💳 CheckoutForm: Chargily checkout created, redirecting...')
            console.log('💳 CheckoutForm: Checkout URL:', paymentResult.checkout_url)
            // Redirect to Chargily payment page
            window.location.href = paymentResult.checkout_url
          } else {
            console.error('🔴 CheckoutForm: Failed to create Chargily checkout:', paymentResult.error)
            setErrors({
              general: paymentResult.error || (locale === 'ar'
                ? 'فشل في إنشاء جلسة الدفع'
                : 'Échec de la création de la session de paiement')
            })
          }
        } else {
          // Cash on delivery - go directly to order page
          console.log('🟢 CheckoutForm: Cash payment, redirecting to order page...')
          router.push(`/stores/${tenant.slug}/orders/${result.order?.id}?success=true`)
        }
      } else {
        console.error('🔴 CheckoutForm: Order creation failed:', result.error)
        setErrors({ general: result.error || 'Une erreur est survenue' })
      }
    } catch (error) {
      console.error('🔴 CheckoutForm: Caught error:', error)
      console.error('🔴 CheckoutForm: Error details:', JSON.stringify(error, null, 2))
      setErrors({ general: locale === 'ar' ? 'حدث خطأ غير متوقع' : 'Une erreur inattendue est survenue' })
    } finally {
      console.log('🛒 CheckoutForm: Submission complete, resetting loading state')
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="lg:grid lg:grid-cols-2 lg:gap-x-12 xl:gap-x-16">
      {/* Order Summary */}
      <div className="lg:order-2">
        <h2 className="text-lg font-medium text-gray-900 mb-4">
          {locale === 'ar' ? 'ملخص الطلب' : 'Résumé de la commande'}
        </h2>

        <div className="mt-4 bg-white rounded-lg shadow p-6">
          <div className="flow-root">
            <ul className="-my-6 divide-y divide-gray-200">
              {cartItems.map((item) => {
                const product = item.products
                return (
                  <li key={item.id} className="flex py-6">
                    <div className={`h-24 w-24 flex-shrink-0 overflow-hidden rounded-md border border-gray-200 ${isRTL ? 'ml-4' : 'mr-4'}`}>
                      {product.image_url ? (
                        <Image
                          src={product.image_url}
                          alt={locale === 'ar' ? product.name_ar || product.name : product.name}
                          width={96}
                          height={96}
                          className="h-full w-full object-cover object-center"
                        />
                      ) : (
                        <div className="h-full w-full bg-gray-200 flex items-center justify-center">
                          <ShoppingBag className="h-8 w-8 text-gray-400" />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col">
                      <div>
                        <div className={`flex justify-between text-base font-medium text-gray-900 ${isRTL ? 'flex-row-reverse' : ''}`}>
                          <h3>
                            {locale === 'ar' ? product.name_ar || product.name : product.name}
                          </h3>
                          <p className={`${isRTL ? 'mr-4' : 'ml-4'}`}>
                            {formatPrice(product.price * item.quantity)}
                          </p>
                        </div>
                        <p className="mt-1 text-sm text-gray-500">
                          {formatPrice(product.price)} × {item.quantity}
                        </p>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>

          {/* Promotion Code Section */}
          <div className="border-t border-gray-200 pt-4 mt-6">
            {!appliedPromotion ? (
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  <Tag className="inline h-4 w-4 mr-1" />
                  {locale === 'ar' ? 'كود الخصم' : 'Code promo'}
                </label>
                <div className={`flex gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <input
                    type="text"
                    value={promotionCode}
                    onChange={(e) => setPromotionCode(e.target.value.toUpperCase())}
                    placeholder={locale === 'ar' ? 'أدخل الكود' : 'Entrez le code'}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm uppercase"
                    disabled={applyingPromotion}
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromotion}
                    disabled={!promotionCode.trim() || applyingPromotion}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {applyingPromotion ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      locale === 'ar' ? 'تطبيق' : 'Appliquer'
                    )}
                  </button>
                </div>
                {promotionError && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <X className="w-4 h-4" />
                    {promotionError}
                  </p>
                )}
              </div>
            ) : (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <div className="flex items-center gap-2">
                    <Check className="w-5 h-5 text-green-600" />
                    <div>
                      <p className="text-sm font-medium text-green-900">
                        {appliedPromotion.code}
                      </p>
                      <p className="text-xs text-green-700">
                        {appliedPromotion.name}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemovePromotion}
                    className="p-1 hover:bg-green-100 rounded transition-colors"
                    title={locale === 'ar' ? 'إزالة' : 'Retirer'}
                  >
                    <X className="w-4 h-4 text-green-700" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Totals */}
          <div className="border-t border-gray-200 pt-4 mt-4">
            <div className={`flex justify-between text-base font-medium text-gray-900 ${isRTL ? 'flex-row-reverse' : ''}`}>
              <p>{locale === 'ar' ? 'المجموع الفرعي' : 'Sous-total'}</p>
              <p>{formatPrice(subtotal)}</p>
            </div>
            <div className={`flex justify-between text-base text-gray-600 mt-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
              <p>{locale === 'ar' ? 'رسوم التوصيل' : 'Frais de livraison'}</p>
              <p>
                {appliedPromotion?.type === 'free_shipping' ? (
                  <span className="text-green-600 font-medium">
                    {locale === 'ar' ? 'مجاناً' : 'Gratuit'}
                  </span>
                ) : (
                  formatPrice(deliveryFee)
                )}
              </p>
            </div>
            {discount > 0 && (
              <div className={`flex justify-between text-base text-green-600 mt-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <p className="font-medium">
                  <Tag className="inline h-4 w-4 mr-1" />
                  {locale === 'ar' ? 'الخصم' : 'Réduction'}
                </p>
                <p className="font-medium">-{formatPrice(discount)}</p>
              </div>
            )}
            <div className={`flex justify-between text-base font-medium text-gray-900 mt-4 pt-4 border-t ${isRTL ? 'flex-row-reverse' : ''}`}>
              <p>{locale === 'ar' ? 'المجموع الكلي' : 'Total'}</p>
              <p>{formatPrice(total)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Information */}
      <div className="lg:order-1">
        <div className="mt-10 lg:mt-0">
          <h2 className="text-lg font-medium text-gray-900 flex items-center gap-2">
            <User className="h-5 w-5" />
            {locale === 'ar' ? 'معلومات العميل' : 'Informations client'}
          </h2>

          <div className="mt-4 bg-white rounded-lg shadow p-6">
            <div className="grid grid-cols-1 gap-y-6 sm:grid-cols-2 sm:gap-x-4">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700">
                  {locale === 'ar' ? 'الاسم الكامل' : 'Nom complet'}
                </label>
                <input
                  type="text"
                  value={formData.customer_name}
                  onChange={(e) => handleInputChange('customer_name', e.target.value)}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 ${errors.customer_name ? 'border-red-300' : ''}`}
                  dir={isRTL ? 'rtl' : 'ltr'}
                />
                {errors.customer_name && (
                  <p className="mt-2 text-sm text-red-600">{errors.customer_name}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  <Phone className="inline h-4 w-4 mr-1" />
                  {locale === 'ar' ? 'رقم الهاتف' : 'Téléphone'}
                </label>
                <input
                  type="tel"
                  value={formData.customer_phone}
                  onChange={(e) => handleInputChange('customer_phone', e.target.value)}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 ${errors.customer_phone ? 'border-red-300' : ''}`}
                  dir="ltr"
                />
                {errors.customer_phone && (
                  <p className="mt-2 text-sm text-red-600">{errors.customer_phone}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  <Mail className="inline h-4 w-4 mr-1" />
                  {locale === 'ar' ? 'البريد الإلكتروني (اختياري)' : 'Email (optionnel)'}
                </label>
                <input
                  type="email"
                  value={formData.customer_email}
                  onChange={(e) => handleInputChange('customer_email', e.target.value)}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 ${errors.customer_email ? 'border-red-300' : ''}`}
                  dir="ltr"
                />
                {errors.customer_email && (
                  <p className="mt-2 text-sm text-red-600">{errors.customer_email}</p>
                )}
              </div>
            </div>
          </div>

          <h2 className="text-lg font-medium text-gray-900 mt-8 flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            {locale === 'ar' ? 'عنوان التوصيل' : 'Adresse de livraison'}
          </h2>

          <div className="mt-4 bg-white rounded-lg shadow p-6">
            <div className="grid grid-cols-1 gap-y-6 sm:grid-cols-2 sm:gap-x-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  {locale === 'ar' ? 'الولاية' : 'Wilaya'}
                </label>
                <select
                  value={formData.wilaya}
                  onChange={(e) => handleInputChange('wilaya', e.target.value)}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 ${errors.wilaya ? 'border-red-300' : ''}`}
                >
                  <option value="">{locale === 'ar' ? 'اختر الولاية' : 'Choisir une wilaya'}</option>
                  {ALGERIA_WILAYAS.map((wilaya) => (
                    <option key={wilaya} value={wilaya}>
                      {wilaya}
                    </option>
                  ))}
                </select>
                {errors.wilaya && (
                  <p className="mt-2 text-sm text-red-600">{errors.wilaya}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  {locale === 'ar' ? 'البلدية' : 'Commune'}
                </label>
                <input
                  type="text"
                  value={formData.commune}
                  onChange={(e) => handleInputChange('commune', e.target.value)}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 ${errors.commune ? 'border-red-300' : ''}`}
                  dir={isRTL ? 'rtl' : 'ltr'}
                />
                {errors.commune && (
                  <p className="mt-2 text-sm text-red-600">{errors.commune}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700">
                  {locale === 'ar' ? 'العنوان التفصيلي' : 'Adresse détaillée'}
                </label>
                <textarea
                  rows={3}
                  value={formData.delivery_address}
                  onChange={(e) => handleInputChange('delivery_address', e.target.value)}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 ${errors.delivery_address ? 'border-red-300' : ''}`}
                  dir={isRTL ? 'rtl' : 'ltr'}
                />
                {errors.delivery_address && (
                  <p className="mt-2 text-sm text-red-600">{errors.delivery_address}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700">
                  {locale === 'ar' ? 'ملاحظات إضافية (اختياري)' : 'Notes supplémentaires (optionnel)'}
                </label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => handleInputChange('notes', e.target.value)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  dir={isRTL ? 'rtl' : 'ltr'}
                />
              </div>
            </div>
          </div>

          <h2 className="text-lg font-medium text-gray-900 mt-8">
            {locale === 'ar' ? 'طريقة الدفع' : 'Mode de paiement'}
          </h2>

          <div className="mt-4 bg-white rounded-lg shadow p-6">
            <PaymentMethodSelector
              value={formData.payment_method}
              onChange={(value) => handleInputChange('payment_method', value)}
              locale={locale}
              disabled={isSubmitting}
              showCardOption={tenant.online_payments_enabled || false}
            />
          </div>

          {errors.general && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-600">{errors.general}</p>
            </div>
          )}

          <div className="mt-10">
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full"
              size="lg"
            >
              {isSubmitting ? (
                <div className="flex items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {locale === 'ar' ? 'جاري المعالجة...' : 'Traitement en cours...'}
                </div>
              ) : (
                locale === 'ar' ? 'تأكيد الطلب' : 'Confirmer la commande'
              )}
            </Button>
          </div>
        </div>
      </div>
    </form>
  )
}