'use server'

import { createServerClient } from '@/lib/supabase/server'

/**
 * Platform-Wide Analytics Server Actions
 *
 * Provides comprehensive analytics for the global admin (platform owner).
 * Includes revenue tracking, store performance, product rankings, and user metrics.
 */

// ============================================================================
// Types
// ============================================================================

/**
 * Platform Overview Statistics
 */
export interface PlatformStats {
  totalRevenue: number              // Total revenue across all stores (DZD)
  totalOrders: number               // Total orders count
  totalStores: number               // Total stores count
  activeStores: number              // Active stores count
  totalProducts: number             // Total products count
  totalCustomers: number            // Total unique customers
  averageOrderValue: number         // Average order value (DZD)
  conversionRate: number            // Conversion rate percentage
}

/**
 * Store Performance Metrics
 */
export interface StorePerformance {
  tenant_id: string
  store_name: string
  store_slug: string
  total_revenue: number
  order_count: number
  product_count: number
  average_order_value: number
  is_active: boolean | null
}

/**
 * Product Ranking (Platform-Wide)
 */
export interface ProductRanking {
  product_id: string
  product_name: string
  store_name: string
  store_slug: string
  total_quantity_sold: number
  total_revenue: number             // Revenue from this product (DZD)
  order_count: number               // Number of orders containing this product
}

/**
 * Revenue Trend Data Point
 */
export interface RevenueTrend {
  date: string                      // ISO date string
  revenue: number                   // Revenue for that day (DZD)
  order_count: number               // Number of orders
}

/**
 * Time Period Filter
 */
export type TimePeriod = '7days' | '30days' | '90days' | '1year' | 'all'

// ============================================================================
// Server Actions
// ============================================================================

/**
 * Get Platform Overview Statistics
 *
 * Returns high-level metrics for the entire platform.
 *
 * @param period - Time period to analyze
 * @returns Platform statistics or error
 */
export async function getPlatformStats(
  period: TimePeriod = '30days'
): Promise<{ data: PlatformStats | null; error: string | null }> {
  try {
    const supabase = await createServerClient()

    // Calculate date range
    const dateFilter = getDateFilter(period)

    // Get total revenue and order count
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('total, status')
      .gte('created_at', dateFilter)

    if (ordersError) throw ordersError

    const completedOrders = orders?.filter(o =>
      o.status === 'delivered' || o.status === 'completed'
    ) || []

    const totalRevenue = completedOrders.reduce((sum, order) => sum + (order.total || 0), 0)
    const totalOrders = completedOrders.length

    // Get store counts
    const { count: totalStores, error: storesError } = await supabase
      .from('tenants')
      .select('*', { count: 'exact', head: true })

    if (storesError) throw storesError

    const { count: activeStores, error: activeStoresError } = await supabase
      .from('tenants')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true)

    if (activeStoresError) throw activeStoresError

    // Get product count
    const { count: totalProducts, error: productsError } = await supabase
      .from('products')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true)

    if (productsError) throw productsError

    // Get unique customer count
    const { data: uniqueCustomers, error: customersError } = await supabase
      .from('orders')
      .select('user_id')
      .gte('created_at', dateFilter)

    if (customersError) throw customersError

    const totalCustomers = new Set(uniqueCustomers?.map(o => o.user_id)).size

    // Calculate metrics
    const averageOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0
    const conversionRate = 0 // TODO: Implement with visit tracking

    return {
      data: {
        totalRevenue,
        totalOrders,
        totalStores: totalStores || 0,
        activeStores: activeStores || 0,
        totalProducts: totalProducts || 0,
        totalCustomers,
        averageOrderValue,
        conversionRate
      },
      error: null
    }
  } catch (err) {
    console.error('Error fetching platform stats:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch platform stats'
    }
  }
}

/**
 * Get Store Performance Rankings
 *
 * Returns performance metrics for all stores, sorted by revenue.
 *
 * @param period - Time period to analyze
 * @param limit - Maximum number of stores to return
 * @returns Array of store performance metrics or error
 */
export async function getStorePerformance(
  period: TimePeriod = '30days',
  limit: number = 10
): Promise<{ data: StorePerformance[] | null; error: string | null }> {
  try {
    const supabase = await createServerClient()
    const dateFilter = getDateFilter(period)

    // Get all tenants
    const { data: tenants, error: tenantsError } = await supabase
      .from('tenants')
      .select('id, name, slug, is_active')

    if (tenantsError) throw tenantsError

    // Get orders grouped by tenant
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('tenant_id, total, status')
      .gte('created_at', dateFilter)

    if (ordersError) throw ordersError

    // Get product counts per tenant
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('tenant_id')
      .eq('is_active', true)

    if (productsError) throw productsError

    // Calculate metrics for each store
    const storeMetrics: StorePerformance[] = tenants?.map(tenant => {
      const storeOrders = orders?.filter(o =>
        o.tenant_id === tenant.id &&
        (o.status === 'delivered' || o.status === 'completed')
      ) || []

      const totalRevenue = storeOrders.reduce((sum, order) => sum + (order.total || 0), 0)
      const orderCount = storeOrders.length
      const productCount = products?.filter(p => p.tenant_id === tenant.id).length || 0
      const averageOrderValue = orderCount > 0 ? Math.round(totalRevenue / orderCount) : 0

      return {
        tenant_id: tenant.id,
        store_name: tenant.name,
        store_slug: tenant.slug,
        total_revenue: totalRevenue,
        order_count: orderCount,
        product_count: productCount,
        average_order_value: averageOrderValue,
        is_active: tenant.is_active
      }
    }) || []

    // Sort by revenue (descending) and limit
    const sortedStores = storeMetrics
      .sort((a, b) => b.total_revenue - a.total_revenue)
      .slice(0, limit)

    return { data: sortedStores, error: null }
  } catch (err) {
    console.error('Error fetching store performance:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch store performance'
    }
  }
}

/**
 * Get Top-Selling Products (Platform-Wide)
 *
 * Returns the best-selling products across all stores.
 *
 * @param period - Time period to analyze
 * @param limit - Maximum number of products to return
 * @returns Array of product rankings or error
 */
export async function getTopProducts(
  period: TimePeriod = '30days',
  limit: number = 20
): Promise<{ data: ProductRanking[] | null; error: string | null }> {
  try {
    const supabase = await createServerClient()
    const dateFilter = getDateFilter(period)

    // Get order items with product and store info
    const { data: orderItems, error: itemsError } = await supabase
      .from('order_items')
      .select(`
        product_id,
        product_name,
        quantity,
        unit_price,
        orders!inner(
          created_at,
          status,
          tenant_id,
          tenants(name, slug)
        )
      `)
      .gte('orders.created_at', dateFilter)
      .in('orders.status', ['delivered', 'completed'])

    if (itemsError) throw itemsError

    // Group by product and calculate metrics
    const productMap: { [key: string]: ProductRanking } = {}

    orderItems?.forEach(item => {
      // product_id may be null; skip items without a product id
      const productKey = item.product_id ?? ''
      if (!productKey) return

      const storeName = item.orders?.tenants?.name || 'Unknown Store'
      const storeSlug = item.orders?.tenants?.slug || ''

      if (!productMap[productKey]) {
        productMap[productKey] = {
          product_id: productKey,
          product_name: item.product_name,
          store_name: storeName,
          store_slug: storeSlug,
          total_quantity_sold: 0,
          total_revenue: 0,
          order_count: 0
        }
      }

      productMap[productKey].total_quantity_sold += item.quantity
      productMap[productKey].total_revenue += item.unit_price * item.quantity
      productMap[productKey].order_count += 1
    })

    // Convert to array and sort by quantity sold
    const rankings = Object.values(productMap)
      .sort((a, b) => b.total_quantity_sold - a.total_quantity_sold)
      .slice(0, limit)

    return { data: rankings, error: null }
  } catch (err) {
    console.error('Error fetching top products:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch top products'
    }
  }
}

/**
 * Get Revenue Trend Over Time
 *
 * Returns daily revenue data for charting.
 *
 * @param period - Time period to analyze
 * @returns Array of revenue data points or error
 */
export async function getRevenueTrend(
  period: TimePeriod = '30days'
): Promise<{ data: RevenueTrend[] | null; error: string | null }> {
  try {
    const supabase = await createServerClient()
    const dateFilter = getDateFilter(period)

    // Get all completed orders in period
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('created_at, total, status')
      .gte('created_at', dateFilter)
      .in('status', ['delivered', 'completed'])
      .order('created_at', { ascending: true })

    if (ordersError) throw ordersError

    // Group by date
    const dailyMap: { [key: string]: { revenue: number; count: number } } = {}

    orders?.forEach(order => {
      // created_at can be null; skip orders without a date
      if (!order.created_at) return
      const date = new Date(order.created_at).toISOString().split('T')[0]

      if (!dailyMap[date]) {
        dailyMap[date] = { revenue: 0, count: 0 }
      }

      dailyMap[date].revenue += order.total || 0
      dailyMap[date].count += 1
    })

    // Convert to array
    const trend: RevenueTrend[] = Object.entries(dailyMap).map(([date, data]) => ({
      date,
      revenue: data.revenue,
      order_count: data.count
    }))

    return { data: trend, error: null }
  } catch (err) {
    console.error('Error fetching revenue trend:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch revenue trend'
    }
  }
}

/**
 * Export Platform Analytics Data (CSV)
 *
 * Generates a CSV export of comprehensive platform analytics.
 *
 * @param period - Time period to export
 * @returns CSV string or error
 */
export async function exportPlatformAnalytics(
  period: TimePeriod = '30days'
): Promise<{ data: string | null; error: string | null }> {
  try {
    // Fetch all analytics data
    const [statsResult, storesResult, productsResult] = await Promise.all([
      getPlatformStats(period),
      getStorePerformance(period, 100),
      getTopProducts(period, 100)
    ])

    if (statsResult.error || storesResult.error || productsResult.error) {
      throw new Error('Failed to fetch analytics data for export')
    }

    // Build CSV
    let csv = 'Platform Analytics Export\n'
    csv += `Period: ${period}\n`
    csv += `Export Date: ${new Date().toISOString()}\n\n`

    // Platform Overview
    csv += 'PLATFORM OVERVIEW\n'
    csv += 'Metric,Value\n'
    csv += `Total Revenue,${statsResult.data?.totalRevenue} DZD\n`
    csv += `Total Orders,${statsResult.data?.totalOrders}\n`
    csv += `Total Stores,${statsResult.data?.totalStores}\n`
    csv += `Active Stores,${statsResult.data?.activeStores}\n`
    csv += `Total Products,${statsResult.data?.totalProducts}\n`
    csv += `Total Customers,${statsResult.data?.totalCustomers}\n`
    csv += `Average Order Value,${statsResult.data?.averageOrderValue} DZD\n\n`

    // Store Performance
    csv += 'STORE PERFORMANCE\n'
    csv += 'Store Name,Store Slug,Total Revenue (DZD),Order Count,Product Count,Average Order Value (DZD),Status\n'
    storesResult.data?.forEach(store => {
      csv += `${store.store_name},${store.store_slug},${store.total_revenue},${store.order_count},${store.product_count},${store.average_order_value},${store.is_active ? 'Active' : 'Inactive'}\n`
    })
    csv += '\n'

    // Top Products
    csv += 'TOP PRODUCTS\n'
    csv += 'Product Name,Store,Total Quantity Sold,Total Revenue (DZD),Order Count\n'
    productsResult.data?.forEach(product => {
      csv += `${product.product_name},${product.store_name},${product.total_quantity_sold},${product.total_revenue},${product.order_count}\n`
    })

    return { data: csv, error: null }
  } catch (err) {
    console.error('Error exporting platform analytics:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to export analytics'
    }
  }
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get Date Filter for SQL Query
 *
 * Returns ISO date string for filtering by time period.
 */
function getDateFilter(period: TimePeriod): string {
  const now = new Date()
  let daysAgo = 30 // Default to 30 days

  switch (period) {
    case '7days':
      daysAgo = 7
      break
    case '30days':
      daysAgo = 30
      break
    case '90days':
      daysAgo = 90
      break
    case '1year':
      daysAgo = 365
      break
    case 'all':
      return '1970-01-01T00:00:00.000Z' // Beginning of time
  }

  const date = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000)
  return date.toISOString()
}
