'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { getPromotions, type Promotion } from '@/app/actions/promotions'
import PromotionsList from '@/components/store-admin/PromotionsList'
import PromotionModal from '@/components/store-admin/PromotionModal'
import { Loader2 } from 'lucide-react'

/**
 * Promotions Management Page Props
 */
interface PromotionsPageProps {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ locale?: string }>
}

/**
 * Promotions Management Page
 *
 * Page for store owners to manage promotional campaigns.
 * Requires products or settings permission.
 *
 * **Features**:
 * - View all promotions
 * - Create new promotions (discount codes, flash sales)
 * - Edit existing promotions
 * - Delete promotions
 * - Activate/deactivate promotions
 * - Permission-based access control
 * - Multi-language support (AR/FR)
 *
 * @example
 * // URL: /stores/my-store/admin/promotions?locale=ar
 */
export default function PromotionsPage({ params, searchParams }: PromotionsPageProps) {
  const router = useRouter()
  const supabase = createClient()

  // State
  const [slug, setSlug] = useState<string>('')
  const [locale, setLocale] = useState<string>('ar')
  const [tenantId, setTenantId] = useState<string>('')
  const [promotions, setPromotions] = useState<Promotion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hasPermission, setHasPermission] = useState(false)

  // Modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedPromotion, setSelectedPromotion] = useState<Promotion | null>(null)

  // Resolve params
  useEffect(() => {
    Promise.all([params, searchParams]).then(([p, sp]) => {
      setSlug(p.slug)
      setLocale(sp.locale || 'ar')
    })
  }, [params, searchParams])

  /**
   * Initialize - Check auth and permissions
   */
  useEffect(() => {
    if (!slug) return

    const initialize = async () => {
      try {
        // Check authentication
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
          router.push(`/stores/${slug}/auth/signin`)
          return
        }

        // Get tenant
        const { data: tenant, error: tenantError } = await supabase
          .from('tenants')
          .select('id')
          .eq('slug', slug)
          .single()

        if (tenantError || !tenant) {
          throw new Error('Store not found')
        }

        setTenantId(tenant.id)

        // Check if user has permission (products or settings)
        const { data: admin, error: adminError } = await supabase
          .from('store_admins')
          .select('permissions')
          .eq('tenant_id', tenant.id)
          .eq('user_id', user.id)
          .single()

        if (adminError || !admin) {
          throw new Error('Not authorized')
        }

        const hasPermission = (admin.permissions as Record<string, boolean>)?.products || (admin.permissions as Record<string, boolean>)?.settings
        if (!hasPermission) {
          setHasPermission(false)
          setError(locale === 'ar'
            ? 'تحتاج إلى صلاحية المنتجات أو الإعدادات لإدارة العروض'
            : 'Vous avez besoin de la permission produits ou paramètres pour gérer les promotions')
          setLoading(false)
          return
        }

        setHasPermission(true)

        // Fetch promotions
        await fetchPromotions(tenant.id)
      } catch (err) {
        console.error('Error initializing:', err)
        setError(err instanceof Error ? err.message : 'Failed to load')
        setLoading(false)
      }
    }

    initialize()
  }, [slug, router, supabase, locale])

  /**
   * Fetch Promotions
   */
  const fetchPromotions = async (tid: string) => {
    try {
      setLoading(true)
      const { data, error: fetchError } = await getPromotions(tid, false) // Get all promotions

      if (fetchError) throw new Error(fetchError)

      setPromotions(data || [])
      setError(null)
    } catch (err) {
      console.error('Error fetching promotions:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch promotions')
    } finally {
      setLoading(false)
    }
  }

  /**
   * Handle Refresh
   */
  const handleRefresh = () => {
    if (tenantId) {
      fetchPromotions(tenantId)
    }
  }

  /**
   * Handle Edit
   */
  const handleEdit = (promotion: Promotion) => {
    setSelectedPromotion(promotion)
    setModalOpen(true)
  }

  /**
   * Handle Add
   */
  const handleAdd = () => {
    setSelectedPromotion(null)
    setModalOpen(true)
  }

  /**
   * Handle Modal Close
   */
  const handleModalClose = () => {
    setModalOpen(false)
    setSelectedPromotion(null)
  }

  /**
   * Handle Modal Success
   */
  const handleModalSuccess = () => {
    handleRefresh()
    handleModalClose()
  }

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">
            {locale === 'ar' ? 'جاري التحميل...' : 'Chargement...'}
          </p>
        </div>
      </div>
    )
  }

  // Error state (not authorized)
  if (error || !hasPermission) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4">
          <p className="font-medium">
            {locale === 'ar' ? 'خطأ' : 'Erreur'}
          </p>
          <p className="text-sm mt-1">
            {error || (locale === 'ar'
              ? 'غير مصرح بالوصول'
              : 'Accès non autorisé')}
          </p>
        </div>
      </div>
    )
  }

  // Main content
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <PromotionsList
        promotions={promotions}
        tenantId={tenantId}
        locale={locale}
        onRefresh={handleRefresh}
        onEdit={handleEdit}
        onAdd={handleAdd}
      />

      <PromotionModal
        isOpen={modalOpen}
        onClose={handleModalClose}
        onSuccess={handleModalSuccess}
        tenantId={tenantId}
        promotion={selectedPromotion}
        locale={locale}
      />
    </div>
  )
}
