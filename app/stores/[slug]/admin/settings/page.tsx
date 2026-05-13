import { createServerClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { StoreAdminLayout } from '@/components/store-admin/StoreAdminLayout'
import { Settings, Store, Phone, Mail, MapPin, Palette, DollarSign, Package, Bell, CreditCard, ChevronRight } from 'lucide-react'
import Link from 'next/link'

interface StoreSettingsPageProps {
  params: Promise<{
    slug: string
  }>
  searchParams: Promise<{
    locale?: 'fr' | 'ar'
  }>
}

export default async function StoreSettingsPage({ params, searchParams }: StoreSettingsPageProps) {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const locale = (resolvedSearchParams.locale || 'ar') as 'fr' | 'ar'
  const supabase = await createServerClient()
  const isRTL = locale === 'ar'

  // Check authentication
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect(`/stores/${resolvedParams.slug}/auth/signin?redirect=/stores/${resolvedParams.slug}/admin/settings`)
  }

  // Get tenant information
  const { data: tenant } = await supabase
    .from('tenants')
    .select('*')
    .eq('slug', resolvedParams.slug)
    .eq('is_active', true)
    .single()

  if (!tenant) {
    redirect('/')
  }

  // Check if user is authorized store admin
  const { data: storeAdmin } = await supabase
    .from('store_admins')
    .select('*')
    .eq('user_id', user.id)
    .eq('tenant_id', tenant.id)
    .eq('is_active', true)
    .single()

  if (!storeAdmin) {
    redirect(`/stores/${resolvedParams.slug}?locale=${locale}`)
  }

  // Check if user has settings permission
  if (!(storeAdmin.permissions as Record<string, boolean>)?.settings) {
    redirect(`/stores/${resolvedParams.slug}/admin?locale=${locale}`)
  }

  // Server action to update store settings
  async function updateStoreSettings(formData: FormData) {
    'use server'

    const supabase = await createServerClient()

    // Re-verify user permissions (security)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { success: false, error: 'Not authenticated' }
    }

    if (!tenant) return { success: false, error: 'Tenant not found' }

    const { data: storeAdmin } = await supabase
      .from('store_admins')
      .select('permissions, tenant_id')
      .eq('user_id', user.id)
      .eq('tenant_id', tenant.id)
      .eq('is_active', true)
      .single()

    if (!storeAdmin || !(storeAdmin.permissions as Record<string, boolean>)?.settings) {
      return { success: false, error: 'Not authorized' }
    }

    // Prepare update data
    const updateData = {
      name: formData.get('name') as string,
      name_ar: (formData.get('name_ar') as string) || null,
      name_fr: (formData.get('name_fr') as string) || null,
      contact_phone: (formData.get('contact_phone') as string) || null,
      contact_email: (formData.get('contact_email') as string) || null,
      address: (formData.get('address') as string) || null,
      primary_color: (formData.get('primary_color') as string) || '#10B981',
      minimum_order: parseInt(formData.get('minimum_order') as string) || 1000,
      delivery_fee: parseInt(formData.get('delivery_fee') as string) || 200,
      updated_at: new Date().toISOString()
    }

    // Update tenant
    const { error } = await supabase
      .from('tenants')
      .update(updateData)
      .eq('id', tenant.id)

    if (error) {
      console.error('Error updating store settings:', error)
      return { success: false, error: error.message }
    }

    // Revalidate cache
    revalidatePath(`/stores/${resolvedParams.slug}/admin/settings`)
    revalidatePath(`/stores/${resolvedParams.slug}`)

    return { success: true }
  }

  const t = {
    title: locale === 'ar' ? 'إعدادات المتجر' : 'Paramètres du magasin',
    description: locale === 'ar'
      ? 'إدارة إعدادات المتجر والعلامة التجارية ومعلومات الاتصال'
      : 'Gérez les paramètres de votre magasin, la marque et les informations de contact',
    generalSettings: locale === 'ar' ? 'الإعدادات العامة' : 'Paramètres généraux',
    contactInfo: locale === 'ar' ? 'معلومات الاتصال' : 'Informations de contact',
    branding: locale === 'ar' ? 'العلامة التجارية' : 'Marque',
    businessSettings: locale === 'ar' ? 'إعدادات العمل' : 'Paramètres commerciaux',
    storeName: locale === 'ar' ? 'اسم المتجر' : 'Nom du magasin',
    storeNamePrimary: locale === 'ar' ? 'الاسم الأساسي' : 'Nom principal',
    storeNameAr: locale === 'ar' ? 'الاسم بالعربية' : 'Nom en arabe',
    storeNameFr: locale === 'ar' ? 'الاسم بالفرنسية' : 'Nom en français',
    address: locale === 'ar' ? 'العنوان' : 'Adresse',
    addressPlaceholder: locale === 'ar' ? 'أدخل عنوان المتجر الكامل' : 'Entrez l\'adresse complète du magasin',
    phone: locale === 'ar' ? 'رقم الهاتف' : 'Téléphone',
    phonePlaceholder: locale === 'ar' ? 'مثال: 0555123456' : 'Ex: 0555123456',
    email: locale === 'ar' ? 'البريد الإلكتروني' : 'Email',
    emailPlaceholder: locale === 'ar' ? 'contact@example.com' : 'contact@example.com',
    primaryColor: locale === 'ar' ? 'اللون الأساسي' : 'Couleur principale',
    primaryColorDesc: locale === 'ar'
      ? 'يستخدم للأزرار والروابط والعناصر التفاعلية'
      : 'Utilisé pour les boutons, liens et éléments interactifs',
    currency: locale === 'ar' ? 'العملة' : 'Devise',
    minimumOrder: locale === 'ar' ? 'الحد الأدنى للطلب' : 'Commande minimum',
    minimumOrderDesc: locale === 'ar'
      ? 'الحد الأدنى لمبلغ الطلب بالدينار الجزائري'
      : 'Montant minimum de commande en DZD',
    deliveryFee: locale === 'ar' ? 'رسوم التوصيل' : 'Frais de livraison',
    deliveryFeeDesc: locale === 'ar'
      ? 'رسوم التوصيل الافتراضية بالدينار الجزائري'
      : 'Frais de livraison par défaut en DZD',
    storeSlug: locale === 'ar' ? 'معرّف المتجر (URL)' : 'Identifiant du magasin (URL)',
    slugReadonly: locale === 'ar'
      ? 'لا يمكن تغيير معرّف المتجر بعد الإنشاء'
      : 'L\'identifiant ne peut pas être modifié après la création',
    save: locale === 'ar' ? 'حفظ التغييرات' : 'Enregistrer les modifications',
    cancel: locale === 'ar' ? 'إلغاء' : 'Annuler',
    saveSuccess: locale === 'ar' ? 'تم حفظ الإعدادات بنجاح' : 'Paramètres enregistrés avec succès'
  }

  return (
    <StoreAdminLayout tenant={tenant} locale={locale}>
      <div className={`${isRTL ? 'text-right' : 'text-left'}`}>
        {/* Header */}
        <div className="mb-8">
          <div className={`flex items-center gap-3 mb-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
            <Settings className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">{t.title}</h1>
          </div>
          <p className="text-gray-600">{t.description}</p>
        </div>

        {/* Settings Navigation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {/* Notifications Card */}
          <Link
            href={`/stores/${tenant.slug}/admin/settings/notifications?locale=${locale}`}
            className={`bg-white rounded-lg shadow border border-gray-200 p-6 hover:shadow-md hover:border-blue-300 transition-all group ${isRTL ? 'text-right' : 'text-left'}`}
          >
            <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
              <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <div className="p-3 bg-blue-100 rounded-lg group-hover:bg-blue-200 transition-colors">
                  <Bell className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {locale === 'ar' ? 'إعدادات الإشعارات' : 'Notifications'}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {locale === 'ar'
                      ? 'إدارة إشعارات البريد الإلكتروني والرسائل النصية'
                      : 'Gérer les notifications email et SMS'}
                  </p>
                </div>
              </div>
              <ChevronRight className={`w-5 h-5 text-gray-400 group-hover:text-blue-600 transition-colors ${isRTL ? 'rotate-180' : ''}`} />
            </div>
          </Link>

          {/* Payments Card */}
          <Link
            href={`/stores/${tenant.slug}/admin/settings/payments?locale=${locale}`}
            className={`bg-white rounded-lg shadow border border-gray-200 p-6 hover:shadow-md hover:border-blue-300 transition-all group ${isRTL ? 'text-right' : 'text-left'}`}
          >
            <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
              <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <div className="p-3 bg-green-100 rounded-lg group-hover:bg-green-200 transition-colors">
                  <CreditCard className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {locale === 'ar' ? 'إعدادات الدفع' : 'Paiements'}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {locale === 'ar'
                      ? 'تكوين طرق الدفع وتكامل Chargily'
                      : 'Configurer les méthodes de paiement et Chargily'}
                  </p>
                </div>
              </div>
              <ChevronRight className={`w-5 h-5 text-gray-400 group-hover:text-blue-600 transition-colors ${isRTL ? 'rotate-180' : ''}`} />
            </div>
          </Link>
        </div>

        <form action={updateStoreSettings as unknown as (fd: FormData) => Promise<void>} className="space-y-6">
          {/* General Settings Section */}
          <div className="bg-white rounded-lg shadow border border-gray-200 p-6">
            <div className={`flex items-center gap-2 mb-6 ${isRTL ? 'flex-row-reverse' : ''}`}>
              <Store className="w-5 h-5 text-gray-700" />
              <h2 className="text-xl font-semibold text-gray-900">{t.generalSettings}</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Store Slug (readonly) */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.storeSlug}
                </label>
                <input
                  type="text"
                  value={tenant.slug}
                  disabled
                  className={`w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed ${isRTL ? 'text-right' : ''}`}
                />
                <p className="text-xs text-gray-500 mt-1">{t.slugReadonly}</p>
              </div>

              {/* Store Name (Primary) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.storeNamePrimary} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  defaultValue={tenant.name}
                  placeholder="Grocery Store"
                  className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isRTL ? 'text-right' : ''}`}
                  required
                />
              </div>

              {/* Store Name (French) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.storeNameFr}
                </label>
                <input
                  type="text"
                  name="name_fr"
                  defaultValue={tenant.name_fr || ''}
                  placeholder="Épicerie"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Store Name (Arabic) */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.storeNameAr}
                </label>
                <input
                  type="text"
                  name="name_ar"
                  defaultValue={tenant.name_ar || ''}
                  placeholder="متجر البقالة"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-right"
                  dir="rtl"
                />
              </div>

              {/* Address */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.address}
                </label>
                <textarea
                  name="address"
                  defaultValue={tenant.address || ''}
                  placeholder={t.addressPlaceholder}
                  rows={3}
                  className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isRTL ? 'text-right' : ''}`}
                  dir={isRTL ? 'rtl' : 'ltr'}
                />
              </div>
            </div>
          </div>

          {/* Contact Information Section */}
          <div className="bg-white rounded-lg shadow border border-gray-200 p-6">
            <div className={`flex items-center gap-2 mb-6 ${isRTL ? 'flex-row-reverse' : ''}`}>
              <Phone className="w-5 h-5 text-gray-700" />
              <h2 className="text-xl font-semibold text-gray-900">{t.contactInfo}</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Phone */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.phone}
                </label>
                <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <Phone className="w-4 h-4 text-gray-400" />
                  <input
                    type="tel"
                    name="contact_phone"
                    defaultValue={tenant.contact_phone || ''}
                    placeholder={t.phonePlaceholder}
                    className={`flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isRTL ? 'text-right' : ''}`}
                    dir="ltr"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.email}
                </label>
                <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <Mail className="w-4 h-4 text-gray-400" />
                  <input
                    type="email"
                    name="contact_email"
                    defaultValue={tenant.contact_email || ''}
                    placeholder={t.emailPlaceholder}
                    className={`flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isRTL ? 'text-right' : ''}`}
                    dir="ltr"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Branding Section */}
          <div className="bg-white rounded-lg shadow border border-gray-200 p-6">
            <div className={`flex items-center gap-2 mb-6 ${isRTL ? 'flex-row-reverse' : ''}`}>
              <Palette className="w-5 h-5 text-gray-700" />
              <h2 className="text-xl font-semibold text-gray-900">{t.branding}</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Primary Color */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.primaryColor}
                </label>
                <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <input
                    type="color"
                    name="primary_color"
                    defaultValue={tenant.primary_color || '#10B981'}
                    className="h-12 w-20 border border-gray-300 rounded-lg cursor-pointer"
                  />
                  <div className="flex-1">
                    <input
                      type="text"
                      value={tenant.primary_color || '#10B981'}
                      readOnly
                      className={`w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 ${isRTL ? 'text-right' : ''}`}
                    />
                    <p className="text-xs text-gray-500 mt-1">{t.primaryColorDesc}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Business Settings Section */}
          <div className="bg-white rounded-lg shadow border border-gray-200 p-6">
            <div className={`flex items-center gap-2 mb-6 ${isRTL ? 'flex-row-reverse' : ''}`}>
              <DollarSign className="w-5 h-5 text-gray-700" />
              <h2 className="text-xl font-semibold text-gray-900">{t.businessSettings}</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Currency (readonly) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.currency}
                </label>
                <input
                  type="text"
                  value={tenant.currency ?? ''}
                  disabled
                  className={`w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed ${isRTL ? 'text-right' : ''}`}
                />
              </div>

              {/* Minimum Order */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.minimumOrder}
                </label>
                <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <Package className="w-4 h-4 text-gray-400" />
                  <input
                    type="number"
                    name="minimum_order"
                    defaultValue={tenant.minimum_order ?? 0}
                    min="0"
                    step="100"
                    className={`flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isRTL ? 'text-right' : ''}`}
                  />
                  <span className="text-gray-600">{tenant.currency}</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">{t.minimumOrderDesc}</p>
              </div>

              {/* Delivery Fee */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.deliveryFee}
                </label>
                <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <MapPin className="w-4 h-4 text-gray-400" />
                  <input
                    type="number"
                    name="delivery_fee"
                    defaultValue={tenant.delivery_fee ?? 0}
                    min="0"
                    step="50"
                    className={`flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isRTL ? 'text-right' : ''}`}
                  />
                  <span className="text-gray-600">{tenant.currency}</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">{t.deliveryFeeDesc}</p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className={`flex justify-end gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
            <button
              type="submit"
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              {t.save}
            </button>
          </div>
        </form>
      </div>
    </StoreAdminLayout>
  )
}

export async function generateMetadata({ searchParams }: StoreSettingsPageProps) {
  const resolvedSearchParams = await searchParams
  const locale = (resolvedSearchParams.locale || 'ar') as 'fr' | 'ar'

  return {
    title: locale === 'ar' ? 'إعدادات المتجر' : 'Paramètres du magasin',
    description: locale === 'ar'
      ? 'إدارة إعدادات المتجر والعلامة التجارية ومعلومات الاتصال'
      : 'Gérez les paramètres de votre magasin, la marque et les informations de contact',
  }
}
