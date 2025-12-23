'use server'

import { createServerActionClient } from '@/lib/supabase/server'

/**
 * Staff Management Server Actions
 *
 * Functions for managing store staff members (store_admins table).
 * Includes CRUD operations for staff members with role and permission management.
 */

/**
 * Staff Member Data Structure
 *
 * Represents a staff member with their profile info, role, and permissions.
 */
export interface StaffMember {
  id: string                          // store_admins.id
  user_id: string                     // User ID from auth.users
  tenant_id: string                   // Store tenant ID
  role: 'owner' | 'admin' | 'manager' // Staff role
  is_active: boolean                  // Active status
  created_at: string                  // Date added
  permissions: {
    products: boolean                 // Can manage products
    orders: boolean                   // Can manage orders
    customers: boolean                // Can view/manage customers
    settings: boolean                 // Can change store settings
  }
  // Profile information (from profiles table)
  profile: {
    email: string
    full_name: string | null
    phone: string | null
  }
}

/**
 * Staff Member Input
 *
 * Data required to create or update a staff member.
 */
export interface StaffMemberInput {
  email: string                       // User email (for lookup/invite)
  role: 'admin' | 'manager'          // Cannot create owners via this system
  permissions: {
    products: boolean
    orders: boolean
    customers: boolean
    settings: boolean
  }
}

/**
 * Get All Staff Members
 *
 * Fetches all staff members for a store with their profile information.
 * Only accessible by store owners.
 *
 * @param tenantId - Store's tenant ID
 * @returns List of staff members or error
 *
 * @example
 * const { data, error } = await getStaffMembers('tenant-123')
 * if (data) {
 *   data.forEach(member => {
 *     console.log(`${member.profile.email} - ${member.role}`)
 *   })
 * }
 */
export async function getStaffMembers(
  tenantId: string
): Promise<{ data: StaffMember[] | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Check current user is owner or has permission
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { data: null, error: 'Not authenticated' }
    }

    // Verify user is owner of this store
    const { data: currentAdmin } = await supabase
      .from('store_admins')
      .select('role')
      .eq('tenant_id', tenantId)
      .eq('user_id', user.id)
      .single()

    if (!currentAdmin || currentAdmin.role !== 'owner') {
      return { data: null, error: 'Only store owners can manage staff' }
    }

    // Fetch all staff members with their profiles
    const { data: staffMembers, error: staffError } = await supabase
      .from('store_admins')
      .select(`
        id,
        user_id,
        tenant_id,
        role,
        is_active,
        created_at,
        permissions,
        profiles!inner(
          email,
          full_name,
          phone
        )
      `)
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })

    if (staffError) throw staffError

    // Transform data to match StaffMember interface
    const transformedData: StaffMember[] = staffMembers?.map((member) => ({
      id: member.id,
      user_id: member.user_id,
      tenant_id: member.tenant_id,
      role: member.role as 'owner' | 'admin' | 'manager',
      is_active: member.is_active,
      created_at: member.created_at,
      permissions: member.permissions || {
        products: false,
        orders: false,
        customers: false,
        settings: false
      },
      profile: {
        email: (member.profiles as { email: string }).email,
        full_name: (member.profiles as { full_name: string | null }).full_name,
        phone: (member.profiles as { phone: string | null }).phone
      }
    })) || []

    return { data: transformedData, error: null }
  } catch (error) {
    console.error('Error fetching staff members:', error)
    return { data: null, error: 'Failed to fetch staff members' }
  }
}

/**
 * Add Staff Member
 *
 * Adds a new staff member to the store.
 * Requires the user to already have an account (profiles table).
 * Only accessible by store owners.
 *
 * @param tenantId - Store's tenant ID
 * @param input - Staff member details
 * @returns Success status or error
 *
 * @example
 * const { data, error } = await addStaffMember('tenant-123', {
 *   email: 'staff@example.com',
 *   role: 'admin',
 *   permissions: { products: true, orders: true, customers: true, settings: false }
 * })
 */
export async function addStaffMember(
  tenantId: string,
  input: StaffMemberInput
): Promise<{ data: { success: boolean } | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Check current user is owner
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { data: null, error: 'Not authenticated' }
    }

    // Verify user is owner of this store
    const { data: currentAdmin } = await supabase
      .from('store_admins')
      .select('role')
      .eq('tenant_id', tenantId)
      .eq('user_id', user.id)
      .single()

    if (!currentAdmin || currentAdmin.role !== 'owner') {
      return { data: null, error: 'Only store owners can add staff' }
    }

    // Find user by email in profiles table
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', input.email.toLowerCase().trim())
      .single()

    if (profileError || !profile) {
      return { data: null, error: 'User not found. They must create an account first.' }
    }

    // Check if user is already a staff member
    const { data: existingStaff } = await supabase
      .from('store_admins')
      .select('id')
      .eq('tenant_id', tenantId)
      .eq('user_id', profile.id)
      .single()

    if (existingStaff) {
      return { data: null, error: 'User is already a staff member of this store' }
    }

    // Validate role (cannot add owners)
    if (input.role === 'owner') {
      return { data: null, error: 'Cannot add owners via this system' }
    }

    // Add staff member
    const { error: insertError } = await supabase
      .from('store_admins')
      .insert({
        tenant_id: tenantId,
        user_id: profile.id,
        role: input.role,
        permissions: input.permissions,
        is_active: true
      })

    if (insertError) throw insertError

    return { data: { success: true }, error: null }
  } catch (error) {
    console.error('Error adding staff member:', error)
    return { data: null, error: 'Failed to add staff member' }
  }
}

/**
 * Update Staff Member
 *
 * Updates a staff member's role and/or permissions.
 * Cannot update owners or change someone to owner role.
 * Only accessible by store owners.
 *
 * @param tenantId - Store's tenant ID
 * @param staffId - Store admin ID (not user_id)
 * @param input - Updated staff details
 * @returns Success status or error
 *
 * @example
 * const { data, error } = await updateStaffMember('tenant-123', 'staff-456', {
 *   email: 'staff@example.com',  // Email not updated, just for reference
 *   role: 'admin',
 *   permissions: { products: true, orders: true, customers: true, settings: true }
 * })
 */
export async function updateStaffMember(
  tenantId: string,
  staffId: string,
  input: StaffMemberInput
): Promise<{ data: { success: boolean } | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Check current user is owner
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { data: null, error: 'Not authenticated' }
    }

    // Verify user is owner of this store
    const { data: currentAdmin } = await supabase
      .from('store_admins')
      .select('role')
      .eq('tenant_id', tenantId)
      .eq('user_id', user.id)
      .single()

    if (!currentAdmin || currentAdmin.role !== 'owner') {
      return { data: null, error: 'Only store owners can update staff' }
    }

    // Get the staff member to update
    const { data: staffMember, error: fetchError } = await supabase
      .from('store_admins')
      .select('role, user_id')
      .eq('id', staffId)
      .eq('tenant_id', tenantId)
      .single()

    if (fetchError || !staffMember) {
      return { data: null, error: 'Staff member not found' }
    }

    // Cannot update owners
    if (staffMember.role === 'owner') {
      return { data: null, error: 'Cannot update store owner' }
    }

    // Cannot change role to owner
    if (input.role === 'owner') {
      return { data: null, error: 'Cannot promote staff to owner role' }
    }

    // Update staff member
    const { error: updateError } = await supabase
      .from('store_admins')
      .update({
        role: input.role,
        permissions: input.permissions
      })
      .eq('id', staffId)
      .eq('tenant_id', tenantId)

    if (updateError) throw updateError

    return { data: { success: true }, error: null }
  } catch (error) {
    console.error('Error updating staff member:', error)
    return { data: null, error: 'Failed to update staff member' }
  }
}

/**
 * Remove Staff Member
 *
 * Removes a staff member from the store (soft delete - sets is_active to false).
 * Cannot remove owners or yourself.
 * Only accessible by store owners.
 *
 * @param tenantId - Store's tenant ID
 * @param staffId - Store admin ID (not user_id)
 * @returns Success status or error
 *
 * @example
 * const { data, error } = await removeStaffMember('tenant-123', 'staff-456')
 * if (data?.success) {
 *   console.log('Staff member removed successfully')
 * }
 */
export async function removeStaffMember(
  tenantId: string,
  staffId: string
): Promise<{ data: { success: boolean } | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Check current user is owner
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { data: null, error: 'Not authenticated' }
    }

    // Verify user is owner of this store
    const { data: currentAdmin } = await supabase
      .from('store_admins')
      .select('role, id')
      .eq('tenant_id', tenantId)
      .eq('user_id', user.id)
      .single()

    if (!currentAdmin || currentAdmin.role !== 'owner') {
      return { data: null, error: 'Only store owners can remove staff' }
    }

    // Get the staff member to remove
    const { data: staffMember, error: fetchError } = await supabase
      .from('store_admins')
      .select('role, user_id')
      .eq('id', staffId)
      .eq('tenant_id', tenantId)
      .single()

    if (fetchError || !staffMember) {
      return { data: null, error: 'Staff member not found' }
    }

    // Cannot remove owners
    if (staffMember.role === 'owner') {
      return { data: null, error: 'Cannot remove store owner' }
    }

    // Cannot remove yourself
    if (staffMember.user_id === user.id) {
      return { data: null, error: 'Cannot remove yourself' }
    }

    // Soft delete (set is_active to false)
    const { error: updateError } = await supabase
      .from('store_admins')
      .update({ is_active: false })
      .eq('id', staffId)
      .eq('tenant_id', tenantId)

    if (updateError) throw updateError

    return { data: { success: true }, error: null }
  } catch (error) {
    console.error('Error removing staff member:', error)
    return { data: null, error: 'Failed to remove staff member' }
  }
}

/**
 * Reactivate Staff Member
 *
 * Reactivates a previously removed staff member.
 * Only accessible by store owners.
 *
 * @param tenantId - Store's tenant ID
 * @param staffId - Store admin ID
 * @returns Success status or error
 *
 * @example
 * const { data, error } = await reactivateStaffMember('tenant-123', 'staff-456')
 */
export async function reactivateStaffMember(
  tenantId: string,
  staffId: string
): Promise<{ data: { success: boolean } | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Check current user is owner
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { data: null, error: 'Not authenticated' }
    }

    // Verify user is owner of this store
    const { data: currentAdmin } = await supabase
      .from('store_admins')
      .select('role')
      .eq('tenant_id', tenantId)
      .eq('user_id', user.id)
      .single()

    if (!currentAdmin || currentAdmin.role !== 'owner') {
      return { data: null, error: 'Only store owners can reactivate staff' }
    }

    // Reactivate staff member
    const { error: updateError } = await supabase
      .from('store_admins')
      .update({ is_active: true })
      .eq('id', staffId)
      .eq('tenant_id', tenantId)

    if (updateError) throw updateError

    return { data: { success: true }, error: null }
  } catch (error) {
    console.error('Error reactivating staff member:', error)
    return { data: null, error: 'Failed to reactivate staff member' }
  }
}
