'use client'

import { useState } from 'react'
import { X, User, Mail, Shield, Check } from 'lucide-react'
import { addStaffMember, updateStaffMember, type StaffMember, type StaffMemberInput } from '@/app/actions/staff'

/**
 * Staff Member Modal Props
 */
interface StaffMemberModalProps {
  isOpen: boolean                     // Modal visibility
  onClose: () => void                 // Close modal callback
  onSuccess: () => void               // Success callback (refresh list)
  tenantId: string                    // Store tenant ID
  staffMember?: StaffMember | null    // Staff member to edit (null = add mode)
  locale?: string                     // Language locale (ar/fr)
}

/**
 * Staff Member Modal Component
 *
 * Modal for adding or editing staff members.
 * Handles form validation, role selection, and permission configuration.
 *
 * **Features**:
 * - Add new staff member by email
 * - Edit existing staff role and permissions
 * - Role selection (admin, manager)
 * - Granular permission toggles
 * - Form validation
 * - Loading states
 * - Error handling
 * - Multi-language support (AR/FR)
 * - RTL layout support
 *
 * @example
 * <StaffMemberModal
 *   isOpen={modalOpen}
 *   onClose={() => setModalOpen(false)}
 *   onSuccess={refreshStaffList}
 *   tenantId="tenant-123"
 *   staffMember={selectedMember}  // null for add mode
 *   locale="ar"
 * />
 */
export default function StaffMemberModal({
  isOpen,
  onClose,
  onSuccess,
  tenantId,
  staffMember = null,
  locale = 'ar'
}: StaffMemberModalProps) {
  const isEditMode = !!staffMember
  const isRTL = locale === 'ar'

  // Form state
  const [email, setEmail] = useState(staffMember?.profile.email || '')
  const [role, setRole] = useState<'admin' | 'manager'>(
    staffMember?.role === 'owner' ? 'admin' : (staffMember?.role || 'admin') as 'admin' | 'manager'
  )
  const [permissions, setPermissions] = useState({
    // Use optional chaining to safely access permissions (may be null)
    products: staffMember?.permissions?.products ?? true,
    orders: staffMember?.permissions?.orders ?? true,
    customers: staffMember?.permissions?.customers ?? false,
    settings: staffMember?.permissions?.settings ?? false
  })

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Labels
  const labels = {
    addTitle: locale === 'ar' ? 'إضافة موظف جديد' : 'Ajouter un Membre',
    editTitle: locale === 'ar' ? 'تعديل الموظف' : 'Modifier le Membre',
    email: locale === 'ar' ? 'البريد الإلكتروني' : 'Email',
    emailPlaceholder: locale === 'ar' ? 'أدخل البريد الإلكتروني' : 'Entrez l\'email',
    emailHelp: locale === 'ar' ? 'يجب أن يكون لدى المستخدم حساب مسبقًا' : 'L\'utilisateur doit avoir un compte',
    role: locale === 'ar' ? 'الدور' : 'Rôle',
    roleAdmin: locale === 'ar' ? 'مسؤول' : 'Administrateur',
    roleManager: locale === 'ar' ? 'مدير' : 'Gestionnaire',
    permissions: locale === 'ar' ? 'الصلاحيات' : 'Permissions',
    permProducts: locale === 'ar' ? 'إدارة المنتجات' : 'Gérer les produits',
    permOrders: locale === 'ar' ? 'إدارة الطلبات' : 'Gérer les commandes',
    permCustomers: locale === 'ar' ? 'عرض العملاء' : 'Voir les clients',
    permSettings: locale === 'ar' ? 'تعديل الإعدادات' : 'Modifier les paramètres',
    cancel: locale === 'ar' ? 'إلغاء' : 'Annuler',
    add: locale === 'ar' ? 'إضافة' : 'Ajouter',
    save: locale === 'ar' ? 'حفظ' : 'Enregistrer',
    adding: locale === 'ar' ? 'جاري الإضافة...' : 'Ajout en cours...',
    saving: locale === 'ar' ? 'جاري الحفظ...' : 'Enregistrement...'
  }

  // Role descriptions
  const roleDescriptions = {
    admin: locale === 'ar'
      ? 'صلاحيات كاملة لإدارة المنتجات والطلبات والعملاء'
      : 'Accès complet pour gérer produits, commandes et clients',
    manager: locale === 'ar'
      ? 'صلاحيات محدودة لإدارة المنتجات والطلبات فقط'
      : 'Accès limité pour gérer produits et commandes uniquement'
  }

  /**
   * Handle Form Submit
   *
   * Validates and submits the form to add or update a staff member.
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      // Validate email
      if (!email.trim()) {
        throw new Error(locale === 'ar' ? 'البريد الإلكتروني مطلوب' : 'Email requis')
      }

      const input: StaffMemberInput = {
        email: email.trim(),
        role,
        permissions
      }

      let result
      if (isEditMode && staffMember) {
        result = await updateStaffMember(tenantId, staffMember.id, input)
      } else {
        result = await addStaffMember(tenantId, input)
      }

      if (result.error) {
        throw new Error(result.error)
      }

      // Success
      onSuccess()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save staff member')
    } finally {
      setIsSubmitting(false)
    }
  }

  /**
   * Handle Permission Toggle
   *
   * Updates a specific permission while maintaining role-based logic.
   */
  const togglePermission = (key: keyof typeof permissions) => {
    setPermissions(prev => ({
      ...prev,
      [key]: !prev[key]
    }))
  }

  /**
   * Handle Role Change
   *
   * Updates role and applies default permissions for that role.
   */
  const handleRoleChange = (newRole: 'admin' | 'manager') => {
    setRole(newRole)

    // Apply default permissions based on role
    if (newRole === 'admin') {
      setPermissions({
        products: true,
        orders: true,
        customers: true,
        settings: false
      })
    } else if (newRole === 'manager') {
      setPermissions({
        products: true,
        orders: true,
        customers: false,
        settings: false
      })
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div
        className={`bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto ${isRTL ? 'text-right' : 'text-left'}`}
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">
            {isEditMode ? labels.editTitle : labels.addTitle}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            disabled={isSubmitting}
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4">
              <p className="text-sm">{error}</p>
            </div>
          )}

          {/* Email Field */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Mail className="w-4 h-4 inline mr-2" />
              {labels.email}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={labels.emailPlaceholder}
              disabled={isEditMode || isSubmitting}
              required
              className={`w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed ${isRTL ? 'text-right' : 'text-left'}`}
            />
            {!isEditMode && (
              <p className="mt-1 text-sm text-gray-600">
                {labels.emailHelp}
              </p>
            )}
          </div>

          {/* Role Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              <Shield className="w-4 h-4 inline mr-2" />
              {labels.role}
            </label>
            <div className="space-y-3">
              {/* Admin Role */}
              <label className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                role === 'admin'
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              } ${isRTL ? 'flex-row-reverse' : ''}`}>
                <input
                  type="radio"
                  name="role"
                  value="admin"
                  checked={role === 'admin'}
                  onChange={() => handleRoleChange('admin')}
                  disabled={isSubmitting}
                  className={`w-4 h-4 text-blue-600 ${isRTL ? 'ml-3' : 'mr-3'}`}
                />
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{labels.roleAdmin}</p>
                  <p className="text-sm text-gray-600">{roleDescriptions.admin}</p>
                </div>
                {role === 'admin' && (
                  <Check className="w-5 h-5 text-blue-600" />
                )}
              </label>

              {/* Manager Role */}
              <label className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                role === 'manager'
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              } ${isRTL ? 'flex-row-reverse' : ''}`}>
                <input
                  type="radio"
                  name="role"
                  value="manager"
                  checked={role === 'manager'}
                  onChange={() => handleRoleChange('manager')}
                  disabled={isSubmitting}
                  className={`w-4 h-4 text-blue-600 ${isRTL ? 'ml-3' : 'mr-3'}`}
                />
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{labels.roleManager}</p>
                  <p className="text-sm text-gray-600">{roleDescriptions.manager}</p>
                </div>
                {role === 'manager' && (
                  <Check className="w-5 h-5 text-blue-600" />
                )}
              </label>
            </div>
          </div>

          {/* Permissions */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              <User className="w-4 h-4 inline mr-2" />
              {labels.permissions}
            </label>
            <div className="space-y-2">
              {/* Products Permission */}
              <label className={`flex items-center p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <input
                  type="checkbox"
                  checked={permissions.products}
                  onChange={() => togglePermission('products')}
                  disabled={isSubmitting}
                  className={`w-4 h-4 text-blue-600 rounded ${isRTL ? 'ml-3' : 'mr-3'}`}
                />
                <span className="text-gray-900">{labels.permProducts}</span>
              </label>

              {/* Orders Permission */}
              <label className={`flex items-center p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <input
                  type="checkbox"
                  checked={permissions.orders}
                  onChange={() => togglePermission('orders')}
                  disabled={isSubmitting}
                  className={`w-4 h-4 text-blue-600 rounded ${isRTL ? 'ml-3' : 'mr-3'}`}
                />
                <span className="text-gray-900">{labels.permOrders}</span>
              </label>

              {/* Customers Permission */}
              <label className={`flex items-center p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <input
                  type="checkbox"
                  checked={permissions.customers}
                  onChange={() => togglePermission('customers')}
                  disabled={isSubmitting}
                  className={`w-4 h-4 text-blue-600 rounded ${isRTL ? 'ml-3' : 'mr-3'}`}
                />
                <span className="text-gray-900">{labels.permCustomers}</span>
              </label>

              {/* Settings Permission */}
              <label className={`flex items-center p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <input
                  type="checkbox"
                  checked={permissions.settings}
                  onChange={() => togglePermission('settings')}
                  disabled={isSubmitting}
                  className={`w-4 h-4 text-blue-600 rounded ${isRTL ? 'ml-3' : 'mr-3'}`}
                />
                <span className="text-gray-900">{labels.permSettings}</span>
              </label>
            </div>
          </div>

          {/* Actions */}
          <div className={`flex gap-3 pt-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {labels.cancel}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting
                ? (isEditMode ? labels.saving : labels.adding)
                : (isEditMode ? labels.save : labels.add)
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
