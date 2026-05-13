'use server'

import { createServerActionClient } from '@/lib/supabase/server'
import { startOfDay, endOfDay, subDays, format } from 'date-fns'

/**
 * Store Analytics Data Structure
 *
 * Complete analytics data returned for a store's dashboard.
 * Includes metrics, trends, and breakdowns for comprehensive business insights.
 */
export interface StoreAnalytics {
  // Overall metrics for the selected time period
  totalRevenue: number          // Total sales in DZD (as integer)
  totalOrders: number            // Number of orders placed
  totalCustomers: number         // Unique customers who placed orders
  averageOrderValue: number      // Mean order total (totalRevenue / totalOrders)

  // Percentage changes compared to previous period (for trend indicators)
  revenueChange: number          // % change in revenue vs previous period
  ordersChange: number           // % change in order count vs previous period
  customersChange: number        // % change in customer count vs previous period

  // Time series data for charts (limited to last 30 days max)
  salesByDay: Array<{
    date: string                 // Formatted date string (e.g., "Dec 22")
    revenue: number              // Daily revenue total
    orders: number               // Daily order count
  }>

  // Top 10 best-selling products by revenue
  topProducts: Array<{
    id: string                   // Product UUID
    name: string                 // Product name for display
    revenue: number              // Total revenue from this product
    quantity: number             // Total units sold
    orders: number               // Number of orders containing this product
  }>

  // Order distribution by status for pie chart
  ordersByStatus: Array<{
    status: string               // Order status key (pending, confirmed, etc.)
    count: number                // Number of orders in this status
    percentage: number           // Percentage of total orders
  }>

  // Most recent orders for quick access
  recentOrders: Array<{
    id: string                   // Order UUID
    order_number: string         // Human-readable order number
    customer_name: string        // Customer display name
    total: number                // Order total in DZD
    status: string               // Current order status
    created_at: string           // ISO timestamp
  }>
}

/**
 * Get Store Analytics
 *
 * Fetches comprehensive analytics for a store including revenue, orders,
 * customers, trends, and breakdowns. Compares current period to previous
 * period of equal length for trend calculations.
 *
 * @param tenantId - Store's tenant UUID
 * @param daysBack - Number of days to analyze (default: 30)
 * @returns Analytics data object or error
 *
 * @example
 * const { data, error } = await getStoreAnalytics('tenant-uuid-123', 30)
 * if (data) {
 *   console.log(`Revenue: ${data.totalRevenue} DZD`)
 *   console.log(`Change: ${data.revenueChange}%`)
 * }
 */
export async function getStoreAnalytics(
  tenantId: string,
  daysBack: number = 30
): Promise<{ data: StoreAnalytics | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Calculate date ranges for current and previous periods
    // Current period: from (today - daysBack) to today
    // Previous period: from (today - 2*daysBack) to (today - daysBack)
    const endDate = endOfDay(new Date())
    const startDate = startOfDay(subDays(endDate, daysBack))
    const previousPeriodStart = startOfDay(subDays(startDate, daysBack))
    const previousPeriodEnd = endOfDay(subDays(endDate, daysBack))

    // Fetch current period orders with status for breakdown
    // We need: total (for revenue), user_id (for unique customers), status, created_at
    const { data: currentOrders, error: currentError } = await supabase
      .from('orders')
      .select('id, total, user_id, status, created_at')
      .eq('tenant_id', tenantId)
      .gte('created_at', startDate.toISOString())
      .lte('created_at', endDate.toISOString())

    if (currentError) throw currentError

    // Fetch previous period orders for comparison (trend calculations)
    // Only need: total, user_id (minimal data for performance)
    const { data: previousOrders, error: previousError } = await supabase
      .from('orders')
      .select('id, total, user_id')
      .eq('tenant_id', tenantId)
      .gte('created_at', previousPeriodStart.toISOString())
      .lte('created_at', previousPeriodEnd.toISOString())

    if (previousError) throw previousError

    // Calculate current period metrics
    const totalRevenue = currentOrders?.reduce((sum, order) => sum + order.total, 0) || 0
    const totalOrders = currentOrders?.length || 0
    // Use Set to count unique customers (multiple orders from same user = 1 customer)
    const uniqueCustomers = new Set(currentOrders?.map(o => o.user_id)).size
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0

    // Calculate previous period metrics for trend comparison
    const previousRevenue = previousOrders?.reduce((sum, order) => sum + order.total, 0) || 0
    const previousOrderCount = previousOrders?.length || 0
    const previousCustomers = new Set(previousOrders?.map(o => o.user_id)).size

    // Calculate percentage changes (positive = growth, negative = decline)
    // Handle division by zero: if previous value is 0, change is 0
    const revenueChange = previousRevenue > 0
      ? ((totalRevenue - previousRevenue) / previousRevenue) * 100
      : 0
    const ordersChange = previousOrderCount > 0
      ? ((totalOrders - previousOrderCount) / previousOrderCount) * 100
      : 0
    const customersChange = previousCustomers > 0
      ? ((uniqueCustomers - previousCustomers) / previousCustomers) * 100
      : 0

    // Build daily sales data for chart (limited to 30 days for performance)
    // Each element represents one day with aggregated revenue and order count
    const salesByDay = Array.from({ length: Math.min(daysBack, 30) }, (_, i) => {
      // Calculate date for this data point (from oldest to newest)
      const date = subDays(endDate, Math.min(daysBack, 30) - 1 - i)
      const dayStart = startOfDay(date)
      const dayEnd = endOfDay(date)

      // Filter orders for this specific day (skip orders without a created_at date)
      const dayOrders = currentOrders?.filter(order => {
        if (!order.created_at) return false
        const orderDate = new Date(order.created_at)
        return orderDate >= dayStart && orderDate <= dayEnd
      }) || []

      return {
        date: format(date, 'MMM dd'),  // e.g., "Dec 22"
        revenue: dayOrders.reduce((sum, order) => sum + order.total, 0),
        orders: dayOrders.length
      }
    })

    // Fetch order items with product info for best-sellers analysis
    // Join with orders table to filter by tenant and date range
    const { data: orderItems, error: itemsError } = await supabase
      .from('order_items')
      .select(`
        product_id,
        product_name,
        quantity,
        unit_price,
        order:orders!inner(tenant_id, created_at)
      `)
      .eq('order.tenant_id', tenantId)
      .gte('order.created_at', startDate.toISOString())
      .lte('order.created_at', endDate.toISOString())

    if (itemsError) throw itemsError

    // Aggregate sales data by product using Map for efficient lookups
    // Each product accumulates: revenue, quantity sold, and unique orders
    const productSales = new Map<string, {
      id: string
      name: string
      revenue: number
      quantity: number
      orders: Set<string>
    }>()

    // Type definition for Supabase query result (avoids 'any' type)
    type OrderItem = {
      product_id: string
      product_name: string
      quantity: number
      unit_price: number
      order: string
    }

    // Iterate through all order items and aggregate by product
    orderItems?.forEach((item) => {
      const typedItem = item as unknown as OrderItem

      // Get existing product entry or create new one
      const existing = productSales.get(typedItem.product_id) || {
        id: typedItem.product_id,
        name: typedItem.product_name,
        revenue: 0,
        quantity: 0,
        orders: new Set<string>()  // Track unique orders containing this product
      }

      // Accumulate sales data
      existing.revenue += typedItem.unit_price * typedItem.quantity
      existing.quantity += typedItem.quantity
      existing.orders.add(typedItem.order)

      productSales.set(typedItem.product_id, existing)
    })

    // Convert Map to array, sort by revenue (highest first), and take top 10
    const topProducts = Array.from(productSales.values())
      .map(p => ({
        id: p.id,
        name: p.name,
        revenue: p.revenue,
        quantity: p.quantity,
        orders: p.orders.size  // Convert Set to count
      }))
      .sort((a, b) => b.revenue - a.revenue)  // Descending order
      .slice(0, 10)

    // Calculate order status distribution for pie chart
    // Count orders by status using Map
    const statusCounts = new Map<string, number>()
    currentOrders?.forEach(order => {
      // status is string | null; skip null statuses
      const status = order.status ?? 'unknown'
      statusCounts.set(status, (statusCounts.get(status) || 0) + 1)
    })

    // Convert to array with percentages, sorted by count (most common first)
    const ordersByStatus = Array.from(statusCounts.entries())
      .map(([status, count]) => ({
        status,
        count,
        percentage: (count / totalOrders) * 100
      }))
      .sort((a, b) => b.count - a.count)

    // Fetch most recent 10 orders for quick access list
    const { data: recentOrdersData, error: recentError } = await supabase
      .from('orders')
      .select(`
        id,
        order_number,
        customer_name,
        total,
        status,
        created_at
      `)
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })  // Newest first
      .limit(10)

    if (recentError) throw recentError

    // Map to clean data structure — coerce nulls to safe defaults
    const recentOrders = recentOrdersData?.map(order => ({
      id: order.id,
      order_number: order.order_number,
      customer_name: order.customer_name,
      total: order.total,
      status: order.status ?? 'pending',
      created_at: order.created_at ?? new Date().toISOString()
    })) || []

    // Return complete analytics object
    return {
      data: {
        totalRevenue,
        totalOrders,
        totalCustomers: uniqueCustomers,
        averageOrderValue,
        revenueChange,
        ordersChange,
        customersChange,
        salesByDay,
        topProducts,
        ordersByStatus,
        recentOrders
      },
      error: null
    }
  } catch (error) {
    // Log error for debugging and return user-friendly message
    console.error('Error fetching store analytics:', error)
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Failed to fetch analytics'
    }
  }
}

/**
 * Get Product Analytics
 *
 * Fetches detailed analytics for a specific product including revenue,
 * quantity sold, and daily sales trend. Useful for product detail pages
 * and performance analysis.
 *
 * @param tenantId - Store's tenant UUID
 * @param productId - Product UUID to analyze
 * @param daysBack - Number of days to analyze (default: 30)
 * @returns Product analytics data or error
 *
 * @example
 * const { data, error } = await getProductAnalytics('tenant-123', 'product-456', 30)
 * if (data) {
 *   console.log(`Sold ${data.totalQuantitySold} units`)
 *   console.log(`Generated ${data.totalRevenue} DZD`)
 * }
 */
export async function getProductAnalytics(
  tenantId: string,
  productId: string,
  daysBack: number = 30
): Promise<{
  data: {
    totalRevenue: number
    totalQuantitySold: number
    totalOrders: number
    averageQuantityPerOrder: number
    salesByDay: Array<{ date: string; quantity: number; revenue: number }>
  } | null
  error: string | null
}> {
  try {
    const supabase = await createServerActionClient()

    // Calculate date range for analysis
    const endDate = endOfDay(new Date())
    const startDate = startOfDay(subDays(endDate, daysBack))

    // Fetch all order items for this product within date range
    // Join with orders table to filter by tenant and validate dates
    const { data: orderItems, error } = await supabase
      .from('order_items')
      .select(`
        quantity,
        unit_price,
        order:orders!inner(tenant_id, created_at)
      `)
      .eq('product_id', productId)
      .eq('order.tenant_id', tenantId)
      .gte('order.created_at', startDate.toISOString())
      .lte('order.created_at', endDate.toISOString())

    if (error) throw error

    // Type definition for Supabase query result
    type ProductOrderItem = {
      quantity: number
      unit_price: number
      order: {
        tenant_id: string
        created_at: string
      }
    }

    const typedItems = (orderItems || []) as unknown as ProductOrderItem[]

    // Calculate aggregate metrics
    const totalRevenue = typedItems.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0)
    const totalQuantitySold = typedItems.reduce((sum, item) => sum + item.quantity, 0)
    const totalOrders = typedItems.length
    const averageQuantityPerOrder = totalOrders > 0 ? totalQuantitySold / totalOrders : 0

    // Build daily sales trend (limited to 30 days for chart performance)
    const salesByDay = Array.from({ length: Math.min(daysBack, 30) }, (_, i) => {
      // Calculate date for this data point (from oldest to newest)
      const date = subDays(endDate, Math.min(daysBack, 30) - 1 - i)
      const dayStart = startOfDay(date)
      const dayEnd = endOfDay(date)

      // Filter items sold on this specific day
      const dayItems = typedItems.filter((item) => {
        const orderDate = new Date(item.order.created_at)
        return orderDate >= dayStart && orderDate <= dayEnd
      })

      return {
        date: format(date, 'MMM dd'),  // e.g., "Dec 22"
        quantity: dayItems.reduce((sum, item) => sum + item.quantity, 0),
        revenue: dayItems.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0)
      }
    })

    return {
      data: {
        totalRevenue,
        totalQuantitySold,
        totalOrders,
        averageQuantityPerOrder,
        salesByDay
      },
      error: null
    }
  } catch (error) {
    // Log error for debugging and return user-friendly message
    console.error('Error fetching product analytics:', error)
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Failed to fetch product analytics'
    }
  }
}
