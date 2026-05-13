'use client'

import { useState } from 'react'
import { Users, UserPlus, Shield, Mail, Phone, Edit, Trash2, Check, RefreshCw } from 'lucide-react'
import { removeStaffMember, reactivateStaffMember, type StaffMember } from '@/app/actions/staff'
import StaffMemberModal from './StaffMemberModal'

/**
 * Staff Members List Props
 */
interface StaffMembersListProps {
  staffMembers: StaffMember[]         // Array of staff members
  tenantId: string                    // Store tenant ID
  locale?: string                     // Language locale (ar/fr)
  onRefresh: () => void               // Callback to refresh list
}

/**
 * Staff Members List Component
 *
 * Displays a list of store staff members with management actions.
 *
 * **Features**:
 * - Staff member cards with profile info
 * - Role badges (owner, admin, manager)
 * - Permission indicators
 * - Edit staff member (modal)
 * - Remove staff member (with confirmation)
 * - Reactivate inactive staff
 * - Add new staff member button
 * - Empty state
 * - Multi-language support (AR/FR)
 * - RTL layout support
 *
 * @example
 * <StaffMembersList
 *   staffMembers={members}
 *   tenantId="tenant-123"
 *   locale="ar"
 *   onRefresh={fetchStaffMembers}
 * />
 */
export default function StaffMembersList({
  staffMembers,
  tenantId,
  locale = 'ar',
  onRefresh
}: StaffMembersListProps) {
  const isRTL = locale === 'ar'

  // Modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedMember, setSelectedMember] = useState<StaffMember | null>(null)

  // Remove confirmation state
  const [removingId, setRemovingId] = useState<string | null>(null)
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null)

  // Labels
  const labels = {
    title: locale === 'ar' ? 'إدارة الموظفين' : 'Gestion du Personnel',
    description: locale === 'ar' ? 'إدارة فريق العمل وصلاحياتهم' : 'Gérez votre équipe et leurs permissions',
    addStaff: locale === 'ar' ? 'إضافة موظف' : 'Ajouter un Membre',
    owner: locale === 'ar' ? 'المالك' : 'Propriétaire',
    admin: locale === 'ar' ? 'مسؤول' : 'Administrateur',
    manager: locale === 'ar' ? 'مدير' : 'Gestionnaire',
    active: locale === 'ar' ? 'نشط' : 'Actif',
    inactive: locale === 'ar' ? 'غير نشط' : 'Inactif',
    permissions: locale === 'ar' ? 'الصلاحيات' : 'Permissions',
    products: locale === 'ar' ? 'منتجات' : 'Produits',
    orders: locale === 'ar' ? 'طلبات' : 'Commandes',
    customers: locale === 'ar' ? 'عملاء' : 'Clients',
    settings: locale === 'ar' ? 'إعدادات' : 'Paramètres',
    edit: locale === 'ar' ? 'تعديل' : 'Modifier',
    remove: locale === 'ar' ? 'إزالة' : 'Retirer',
    reactivate: locale === 'ar' ? 'إعادة تفعيل' : 'Réactiver',
    confirmRemoveTitle: locale === 'ar' ? 'تأكيد الإزالة' : 'Confirmer la suppression',
    confirmRemoveText: locale === 'ar'
      ? 'هل أنت متأكد أنك تريد إزالة هذا الموظف؟'
      : 'Êtes-vous sûr de vouloir retirer ce membre?',
    cancel: locale === 'ar' ? 'إلغاء' : 'Annuler',
    confirm: locale === 'ar' ? 'تأكيد' : 'Confirmer',
    noStaff: locale === 'ar' ? 'لا يوجد موظفين' : 'Aucun membre',
    noStaffText: locale === 'ar' ? 'لم تتم إضافة أي موظفين بعد' : 'Aucun membre n\'a encore été ajouté'
  }

  /**
   * Role badge colors
   */
  const roleBadgeColors = {
    owner: 'bg-purple-100 text-purple-800',
    admin: 'bg-blue-100 text-blue-800',
    manager: 'bg-green-100 text-green-800'
  }

  /**
   * Handle Edit Staff Member
   */
  const handleEdit = (member: StaffMember) => {
    setSelectedMember(member)
    setModalOpen(true)
  }

  /**
   * Handle Add Staff Member
   */
  const handleAdd = () => {
    setSelectedMember(null)
    setModalOpen(true)
  }

  /**
   * Handle Remove Staff Member
   */
  const handleRemove = async (staffId: string) => {
    setRemovingId(staffId)
    try {
      const { error } = await removeStaffMember(tenantId, staffId)
      if (error) throw new Error(error)
      onRefresh()
      setConfirmRemove(null)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to remove staff member')
    } finally {
      setRemovingId(null)
    }
  }

  /**
   * Handle Reactivate Staff Member
   */
  const handleReactivate = async (staffId: string) => {
    setRemovingId(staffId)
    try {
      const { error } = await reactivateStaffMember(tenantId, staffId)
      if (error) throw new Error(error)
      onRefresh()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to reactivate staff member')
    } finally {
      setRemovingId(null)
    }
  }

  return (
    <div className={`${isRTL ? 'text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className={`mb-8 flex flex-col sm:flex-row ${isRTL ? 'sm:flex-row-reverse' : ''} justify-between items-start sm:items-center gap-4`}>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{labels.title}</h1>
          <p className="text-gray-600 mt-2">{labels.description}</p>
        </div>
        {/* Add Staff Button */}
        <button
          onClick={handleAdd}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
        >
          <UserPlus className="w-5 h-5" />
          <span>{labels.addStaff}</span>
        </button>
      </div>

      {/* Staff Members List */}
      {staffMembers.length === 0 ? (
        // Empty State
        <div className="bg-white rounded-lg shadow border border-gray-200 p-12 text-center">
          <Users className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">{labels.noStaff}</h3>
          <p className="text-gray-600 mb-6">{labels.noStaffText}</p>
          <button
            onClick={handleAdd}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <UserPlus className="w-5 h-5" />
            <span>{labels.addStaff}</span>
          </button>
        </div>
      ) : (
        // Staff Grid
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {staffMembers.map((member) => (
            <div
              key={member.id}
              className={`bg-white rounded-lg shadow border border-gray-200 p-6 ${
                !member.is_active ? 'opacity-60' : ''
              }`}
            >
              {/* Profile Section */}
              <div className="flex items-center gap-4 mb-4">
                {/* Avatar */}
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                  {(member.profile.full_name || member.profile.email)[0].toUpperCase()}
                </div>
                {/* Name & Role */}
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">
                    {member.profile.full_name || member.profile.email}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        roleBadgeColors[member.role as keyof typeof roleBadgeColors] ?? 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {labels[member.role as keyof typeof labels] ?? member.role}
                    </span>
                    {!member.is_active && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
                        {labels.inactive}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Contact Info */}
              <div className="space-y-2 mb-4 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  <span className="truncate">{member.profile.email}</span>
                </div>
                {member.profile.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    <span>{member.profile.phone}</span>
                  </div>
                )}
              </div>

              {/* Permissions */}
              {member.role !== 'owner' && (
                <div className="mb-4">
                  <p className="text-xs font-medium text-gray-700 mb-2">
                    <Shield className="w-3 h-3 inline mr-1" />
                    {labels.permissions}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {member.permissions?.products && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700">
                        <Check className="w-3 h-3 mr-1" />
                        {labels.products}
                      </span>
                    )}
                    {member.permissions?.orders && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700">
                        <Check className="w-3 h-3 mr-1" />
                        {labels.orders}
                      </span>
                    )}
                    {member.permissions?.customers && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700">
                        <Check className="w-3 h-3 mr-1" />
                        {labels.customers}
                      </span>
                    )}
                    {member.permissions?.settings && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700">
                        <Check className="w-3 h-3 mr-1" />
                        {labels.settings}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Actions */}
              {member.role !== 'owner' && (
                <div className={`flex gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                  {member.is_active ? (
                    <>
                      {/* Edit Button */}
                      <button
                        onClick={() => handleEdit(member)}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium"
                      >
                        <Edit className="w-4 h-4" />
                        <span>{labels.edit}</span>
                      </button>

                      {/* Remove Button */}
                      {confirmRemove === member.id ? (
                        <div className="flex-1 flex gap-2">
                          <button
                            onClick={() => setConfirmRemove(null)}
                            className="flex-1 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm"
                            disabled={removingId === member.id}
                          >
                            {labels.cancel}
                          </button>
                          <button
                            onClick={() => handleRemove(member.id)}
                            className="flex-1 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
                            disabled={removingId === member.id}
                          >
                            {removingId === member.id ? '...' : labels.confirm}
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmRemove(member.id)}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors text-sm font-medium"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>{labels.remove}</span>
                        </button>
                      )}
                    </>
                  ) : (
                    /* Reactivate Button */
                    <button
                      onClick={() => handleReactivate(member.id)}
                      disabled={removingId === member.id}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors text-sm font-medium disabled:opacity-50"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>{labels.reactivate}</span>
                    </button>
                  )}
                </div>
              )}

              {/* Owner Label (no actions) */}
              {member.role === 'owner' && (
                <div className="text-center py-2 text-sm text-gray-500">
                  {locale === 'ar' ? 'لا يمكن تعديل المالك' : 'Impossible de modifier le propriétaire'}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Staff Member Modal */}
      <StaffMemberModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setSelectedMember(null)
        }}
        onSuccess={() => {
          onRefresh()
          setSelectedMember(null)
        }}
        tenantId={tenantId}
        staffMember={selectedMember}
        locale={locale}
      />
    </div>
  )
}
