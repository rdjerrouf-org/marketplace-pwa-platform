'use server'

import { createServerActionClient } from '@/lib/supabase/server'

/**
 * Customer Data Structure
 *
 * Represents a customer with their profile info and order statistics.
 */
export interface Customer {
  id: string                    // User UUID
  email: string                 // Customer email
  full_name: string | null      // Customer's full name
  phone: string | null          // Phone number
  created_at: string            // Account creation date
  totalOrders: number           // Number of orders placed
  totalSpent: number            // Total amount spent (DZD)
  averageOrderValue: number     // Mean order value
  lastOrderDate: string | null  // Date of most recent order
  segment: 'new' | 'returning' | 'vip' | 'at-risk'  // Customer segment
}

/**
 * Customer Segment Definitions
 *
 * - new: 1 order, registered < 30 days ago
 * - returning: 2-5 orders
 * - vip: 6+ orders
 * - at-risk: No orders in last 60 days (but has previous orders)
 */

/**
 * Get All Customers for a Store
 *
 * Fetches all customers who have placed orders at this store,
 * with their order statistics and automatic segmentation.
 *
 * @param tenantId - Store's tenant UUID
 * @param searchQuery - Optional search term (name or email)
 * @param segment - Optional filter by customer segment
 * @returns List of customers with stats or error
 */
export async function getCustomers(
  tenantId: string,
  searchQuery?: string,
  segment?: string
): Promise<{ data: Customer[] | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Get all orders for this store with user info
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select(`
        id,
        user_id,
        total,
        created_at,
        profiles:user_id (
          id,
          email,
          full_name,
          phone,
          created_at
        )
      `)
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })

    if (ordersError) throw ordersError

    // Type definition for the query result
    type OrderWithProfile = {
      id: string
      user_id: string
      total: number
      created_at: string
      profiles: {
        id: string
        email: string
        full_name: string | null
        phone: string | null
        created_at: string
      }
    }

    const typedOrders = (orders || []) as unknown as OrderWithProfile[]

    // Group orders by customer and calculate stats
    const customerMap = new Map<string, {
      profile: OrderWithProfile['profiles']
      orders: Array<{ total: number; created_at: string }>
    }>()

    typedOrders.forEach((order) => {
      if (!order.profiles) return  // Skip if no profile data

      const existing = customerMap.get(order.user_id) || {
        profile: order.profiles,
        orders: []
      }

      existing.orders.push({
        total: order.total,
        created_at: order.created_at
      })

      customerMap.set(order.user_id, existing)
    })

    // Calculate current date for segment logic
    const now = new Date()
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000)

    // Convert map to customer array with calculated fields
    const customers: Customer[] = Array.from(customerMap.entries()).map(([userId, data]) => {
      const totalOrders = data.orders.length
      const totalSpent = data.orders.reduce((sum, order) => sum + order.total, 0)
      const averageOrderValue = totalSpent / totalOrders

      // Find most recent order
      const sortedOrders = [...data.orders].sort((a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
      const lastOrderDate = sortedOrders[0]?.created_at || null
      const lastOrderTime = lastOrderDate ? new Date(lastOrderDate) : null

      // Determine customer segment
      let segment: Customer['segment']
      const accountAge = new Date(data.profile.created_at)

      if (totalOrders === 1 && accountAge > thirtyDaysAgo) {
        segment = 'new'
      } else if (lastOrderTime && lastOrderTime < sixtyDaysAgo) {
        segment = 'at-risk'
      } else if (totalOrders >= 6) {
        segment = 'vip'
      } else {
        segment = 'returning'
      }

      return {
        id: userId,
        email: data.profile.email,
        full_name: data.profile.full_name,
        phone: data.profile.phone,
        created_at: data.profile.created_at,
        totalOrders,
        totalSpent,
        averageOrderValue,
        lastOrderDate,
        segment
      }
    })

    // Apply search filter if provided
    let filteredCustomers = customers
    if (searchQuery && searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim()
      filteredCustomers = customers.filter(customer =>
        customer.email.toLowerCase().includes(query) ||
        (customer.full_name && customer.full_name.toLowerCase().includes(query)) ||
        (customer.phone && customer.phone.includes(query))
      )
    }

    // Apply segment filter if provided
    if (segment && segment !== 'all') {
      filteredCustomers = filteredCustomers.filter(c => c.segment === segment)
    }

    // Sort by total spent (highest first)
    filteredCustomers.sort((a, b) => b.totalSpent - a.totalSpent)

    return {
      data: filteredCustomers,
      error: null
    }
  } catch (error) {
    console.error('Error fetching customers:', error)
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Failed to fetch customers'
    }
  }
}

/**
 * Get Customer Details
 *
 * Fetches detailed information for a specific customer including
 * their complete order history and statistics.
 *
 * @param tenantId - Store's tenant UUID
 * @param customerId - Customer's user UUID
 * @returns Customer details with order history or error
 */
export async function getCustomerDetails(
  tenantId: string,
  customerId: string
): Promise<{
  data: {
    customer: Customer
    orders: Array<{
      id: string
      order_number: string
      total: number
      status: string
      created_at: string
      items_count: number
    }>
  } | null
  error: string | null
}> {
  try {
    const supabase = await createServerActionClient()

    // Get customer profile
    const { data: profileRaw, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', customerId)
      .single()

    // Cast to allow flexible field access (profiles schema may differ from Customer interface)
    const profile = profileRaw as typeof profileRaw & {
      email?: string
      full_name?: string | null
    }

    if (profileError) throw profileError

    // Get all orders for this customer at this store
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select(`
        id,
        order_number,
        total,
        status,
        created_at,
        order_items (id)
      `)
      .eq('tenant_id', tenantId)
      .eq('user_id', customerId)
      .order('created_at', { ascending: false })

    if (ordersError) throw ordersError

    // Type definition for orders with items count
    type OrderWithItems = {
      id: string
      order_number: string
      total: number
      status: string
      created_at: string
      order_items: Array<{ id: string }>
    }

    const typedOrders = (orders || []) as unknown as OrderWithItems[]

    // Calculate customer statistics
    const totalOrders = typedOrders.length
    const totalSpent = typedOrders.reduce((sum, order) => sum + order.total, 0)
    const averageOrderValue = totalOrders > 0 ? totalSpent / totalOrders : 0
    const lastOrderDate = typedOrders[0]?.created_at || null

    // Determine segment (same logic as getCustomers)
    const now = new Date()
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000)
    const lastOrderTime = lastOrderDate ? new Date(lastOrderDate) : null
    const accountAge = new Date(profile.created_at ?? Date.now())

    let segment: Customer['segment']
    if (totalOrders === 1 && accountAge > thirtyDaysAgo) {
      segment = 'new'
    } else if (lastOrderTime && lastOrderTime < sixtyDaysAgo) {
      segment = 'at-risk'
    } else if (totalOrders >= 6) {
      segment = 'vip'
    } else {
      segment = 'returning'
    }

    // Format orders data
    const formattedOrders = typedOrders.map(order => ({
      id: order.id,
      order_number: order.order_number,
      total: order.total,
      status: order.status,
      created_at: order.created_at,
      items_count: order.order_items.length
    }))

    return {
      data: {
        customer: {
          id: profile.id,
          email: profile.email ?? '',
          full_name: profile.full_name ?? null,
          phone: profile.phone ?? null,
          created_at: profile.created_at ?? new Date().toISOString(),
          totalOrders,
          totalSpent,
          averageOrderValue,
          lastOrderDate,
          segment
        },
        orders: formattedOrders
      },
      error: null
    }
  } catch (error) {
    console.error('Error fetching customer details:', error)
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Failed to fetch customer details'
    }
  }
}

/**
 * Get Customer Statistics
 *
 * Fetches aggregate statistics about all customers for a store.
 * Useful for dashboard KPIs and overview metrics.
 *
 * @param tenantId - Store's tenant UUID
 * @returns Customer statistics or error
 */
export async function getCustomerStats(
  tenantId: string
): Promise<{
  data: {
    totalCustomers: number
    newCustomers: number      // New in last 30 days
    returningCustomers: number
    vipCustomers: number
    atRiskCustomers: number
    averageLifetimeValue: number
  } | null
  error: string | null
}> {
  try {
    // Reuse getCustomers to get all customer data with segments
    const { data: customers, error } = await getCustomers(tenantId)

    if (error || !customers) {
      throw new Error(error || 'Failed to fetch customers')
    }

    // Calculate aggregate statistics
    const totalCustomers = customers.length
    const newCustomers = customers.filter(c => c.segment === 'new').length
    const returningCustomers = customers.filter(c => c.segment === 'returning').length
    const vipCustomers = customers.filter(c => c.segment === 'vip').length
    const atRiskCustomers = customers.filter(c => c.segment === 'at-risk').length

    // Calculate average lifetime value (total spent per customer)
    const totalSpent = customers.reduce((sum, c) => sum + c.totalSpent, 0)
    const averageLifetimeValue = totalCustomers > 0 ? totalSpent / totalCustomers : 0

    return {
      data: {
        totalCustomers,
        newCustomers,
        returningCustomers,
        vipCustomers,
        atRiskCustomers,
        averageLifetimeValue
      },
      error: null
    }
  } catch (error) {
    console.error('Error fetching customer stats:', error)
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Failed to fetch customer stats'
    }
  }
}
