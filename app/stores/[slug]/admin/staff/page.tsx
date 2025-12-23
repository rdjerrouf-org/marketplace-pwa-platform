'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { getStaffMembers, type StaffMember } from '@/app/actions/staff'
import StaffMembersList from '@/components/store-admin/StaffMembersList'
import { Loader2 } from 'lucide-react'

/**
 * Staff Management Page Props
 */
interface StaffPageProps {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ locale?: string }>
}

/**
 * Staff Management Page
 *
 * Page for store owners to manage their staff members.
 * Only accessible by store owners (role = 'owner').
 *
 * **Features**:
 * - View all staff members
 * - Add new staff members
 * - Edit staff roles and permissions
 * - Remove/deactivate staff
 * - Reactivate inactive staff
 * - Owner-only access control
 * - Multi-language support (AR/FR)
 *
 * @example
 * // URL: /stores/my-store/admin/staff?locale=ar
 */
export default function StaffPage({ params, searchParams }: StaffPageProps) {
  const router = useRouter()
  const supabase = createClient()

  // State
  const [slug, setSlug] = useState<string>('')
  const [locale, setLocale] = useState<string>('ar')
  const [tenantId, setTenantId] = useState<string>('')
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isOwner, setIsOwner] = useState(false)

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

        // Check if user is owner
        const { data: admin, error: adminError } = await supabase
          .from('store_admins')
          .select('role')
          .eq('tenant_id', tenant.id)
          .eq('user_id', user.id)
          .single()

        if (adminError || !admin) {
          throw new Error('Not authorized')
        }

        if (admin.role !== 'owner') {
          setIsOwner(false)
          setError(locale === 'ar'
            ? 'فقط مالك المتجر يمكنه إدارة الموظفين'
            : 'Seul le propriétaire peut gérer le personnel')
          setLoading(false)
          return
        }

        setIsOwner(true)

        // Fetch staff members
        await fetchStaffMembers(tenant.id)
      } catch (err) {
        console.error('Error initializing:', err)
        setError(err instanceof Error ? err.message : 'Failed to load')
        setLoading(false)
      }
    }

    initialize()
  }, [slug, router, supabase, locale])

  /**
   * Fetch Staff Members
   */
  const fetchStaffMembers = async (tid: string) => {
    try {
      setLoading(true)
      const { data, error: fetchError } = await getStaffMembers(tid)

      if (fetchError) throw new Error(fetchError)

      setStaffMembers(data || [])
      setError(null)
    } catch (err) {
      console.error('Error fetching staff:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch staff')
    } finally {
      setLoading(false)
    }
  }

  /**
   * Handle Refresh
   */
  const handleRefresh = () => {
    if (tenantId) {
      fetchStaffMembers(tenantId)
    }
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

  // Error state (not owner)
  if (error || !isOwner) {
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
      <StaffMembersList
        staffMembers={staffMembers}
        tenantId={tenantId}
        locale={locale}
        onRefresh={handleRefresh}
      />
    </div>
  )
}
