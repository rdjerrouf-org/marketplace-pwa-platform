'use client'

import { useEffect, useState } from 'react'
import { AdminLayout } from '@/components/admin/AdminLayout'
import {
  getPlatformStats,
  getStorePerformance,
  getTopProducts,
  getRevenueTrend,
  exportPlatformAnalytics,
  type PlatformStats,
  type StorePerformance,
  type ProductRanking,
  type RevenueTrend,
  type TimePeriod
} from '@/app/actions/admin-analytics'
import {
  TrendingUp,
  TrendingDown,
  Store,
  ShoppingCart,
  Package,
  Users,
  DollarSign,
  Download,
  Loader2,
  Calendar,
  BarChart3,
  Eye,
  Star
} from 'lucide-react'

/**
 * Global Admin Analytics Page
 *
 * Comprehensive analytics dashboard for platform owner.
 *
 * **Features**:
 * - Platform-wide KPI metrics
 * - Revenue trend visualization
 * - Store performance comparison
 * - Top-selling products ranking
 * - Time period filtering (7/30/90 days, 1 year, all time)
 * - CSV export functionality
 *
 * @example
 * // URL: /admin/analytics
 */
export default function AdminAnalyticsPage() {
  // Time period filter
  const [period, setPeriod] = useState<TimePeriod>('30days')

  // Data state
  const [stats, setStats] = useState<PlatformStats | null>(null)
  const [stores, setStores] = useState<StorePerformance[]>([])
  const [products, setProducts] = useState<ProductRanking[]>([])
  const [trend, setTrend] = useState<RevenueTrend[]>([])

  // UI state
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)

  /**
   * Fetch Analytics Data
   */
  const fetchAnalytics = async () => {
    try {
      setLoading(true)
      setError(null)

      // Fetch all data in parallel
      const [statsResult, storesResult, productsResult, trendResult] = await Promise.all([
        getPlatformStats(period),
        getStorePerformance(period, 10),
        getTopProducts(period, 20),
        getRevenueTrend(period)
      ])

      if (statsResult.error) throw new Error(statsResult.error)
      if (storesResult.error) throw new Error(storesResult.error)
      if (productsResult.error) throw new Error(productsResult.error)
      if (trendResult.error) throw new Error(trendResult.error)

      setStats(statsResult.data)
      setStores(storesResult.data || [])
      setProducts(productsResult.data || [])
      setTrend(trendResult.data || [])
    } catch (err) {
      console.error('Error fetching analytics:', err)
      setError(err instanceof Error ? err.message : 'Failed to load analytics')
    } finally {
      setLoading(false)
    }
  }

  /**
   * Handle Export
   */
  const handleExport = async () => {
    try {
      setExporting(true)
      const { data, error: exportError } = await exportPlatformAnalytics(period)

      if (exportError || !data) {
        throw new Error(exportError || 'Failed to export')
      }

      // Download CSV
      const blob = new Blob([data], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `platform-analytics-${period}-${new Date().toISOString().split('T')[0]}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Error exporting analytics:', err)
      alert(err instanceof Error ? err.message : 'Failed to export analytics')
    } finally {
      setExporting(false)
    }
  }

  // Fetch data on mount and period change
  useEffect(() => {
    fetchAnalytics()
  }, [period])

  // Format currency
  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('fr-DZ', {
      style: 'decimal',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount) + ' DZD'
  }

  // Period labels
  const periodLabels: { [key in TimePeriod]: string } = {
    '7days': 'Last 7 Days',
    '30days': 'Last 30 Days',
    '90days': 'Last 90 Days',
    '1year': 'Last Year',
    'all': 'All Time'
  }

  return (
    <AdminLayout>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                <BarChart3 className="w-8 h-8 text-blue-600" />
                Platform Analytics
              </h1>
              <p className="text-gray-600 mt-2">
                Comprehensive performance metrics across all stores
              </p>
            </div>

            {/* Export Button */}
            <button
              onClick={handleExport}
              disabled={exporting || loading}
              className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {exporting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Exporting...</span>
                </>
              ) : (
                <>
                  <Download className="w-5 h-5" />
                  <span>Export CSV</span>
                </>
              )}
            </button>
          </div>

          {/* Time Period Filter */}
          <div className="mt-6 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-gray-500" />
            <span className="text-sm font-medium text-gray-700">Period:</span>
            <div className="flex gap-2">
              {(Object.keys(periodLabels) as TimePeriod[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  disabled={loading}
                  className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                    period === p
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
                  }`}
                >
                  {periodLabels[p]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-12 h-12 animate-spin text-blue-600" />
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4">
            <p className="font-medium">Error</p>
            <p className="text-sm mt-1">{error}</p>
          </div>
        )}

        {/* Analytics Content */}
        {!loading && !error && stats && (
          <div className="space-y-8">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Total Revenue */}
              <div className="bg-white p-6 rounded-lg shadow border-l-4 border-blue-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Revenue</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">
                      {formatPrice(stats.totalRevenue)}
                    </p>
                  </div>
                  <DollarSign className="w-8 h-8 text-blue-600" />
                </div>
              </div>

              {/* Total Orders */}
              <div className="bg-white p-6 rounded-lg shadow border-l-4 border-green-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Orders</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">
                      {stats.totalOrders.toLocaleString()}
                    </p>
                  </div>
                  <ShoppingCart className="w-8 h-8 text-green-600" />
                </div>
              </div>

              {/* Active Stores */}
              <div className="bg-white p-6 rounded-lg shadow border-l-4 border-purple-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Active Stores</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">
                      {stats.activeStores} / {stats.totalStores}
                    </p>
                  </div>
                  <Store className="w-8 h-8 text-purple-600" />
                </div>
              </div>

              {/* Average Order Value */}
              <div className="bg-white p-6 rounded-lg shadow border-l-4 border-yellow-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Avg Order Value</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">
                      {formatPrice(stats.averageOrderValue)}
                    </p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-yellow-600" />
                </div>
              </div>

              {/* Total Products */}
              <div className="bg-white p-6 rounded-lg shadow border-l-4 border-indigo-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Products</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">
                      {stats.totalProducts.toLocaleString()}
                    </p>
                  </div>
                  <Package className="w-8 h-8 text-indigo-600" />
                </div>
              </div>

              {/* Total Customers */}
              <div className="bg-white p-6 rounded-lg shadow border-l-4 border-pink-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Customers</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">
                      {stats.totalCustomers.toLocaleString()}
                    </p>
                  </div>
                  <Users className="w-8 h-8 text-pink-600" />
                </div>
              </div>
            </div>

            {/* Revenue Trend Chart (Simple Bar Chart) */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                Revenue Trend
              </h2>
              {trend.length > 0 ? (
                <div className="space-y-2">
                  {trend.slice(-14).map((point) => {
                    const maxRevenue = Math.max(...trend.map(t => t.revenue))
                    const barWidth = maxRevenue > 0 ? (point.revenue / maxRevenue) * 100 : 0

                    return (
                      <div key={point.date} className="flex items-center gap-4">
                        <div className="w-24 text-sm text-gray-600">
                          {new Date(point.date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric'
                          })}
                        </div>
                        <div className="flex-1 bg-gray-100 rounded-full h-8 overflow-hidden">
                          <div
                            className="bg-blue-600 h-full flex items-center px-3 text-white text-sm font-medium transition-all"
                            style={{ width: `${Math.max(barWidth, 5)}%` }}
                          >
                            {point.revenue > 0 && formatPrice(point.revenue)}
                          </div>
                        </div>
                        <div className="w-20 text-sm text-gray-600 text-right">
                          {point.order_count} orders
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-8">No revenue data available</p>
              )}
            </div>

            {/* Store Performance Table */}
            <div className="bg-white rounded-lg shadow">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Store className="w-5 h-5 text-purple-600" />
                  Store Performance Rankings
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Rank
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Store
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Revenue
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Orders
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Products
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Avg Order
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {stores.length > 0 ? (
                      stores.map((store, index) => (
                        <tr key={store.tenant_id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              {index < 3 && <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />}
                              <span className="text-sm font-medium text-gray-900">#{index + 1}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div>
                              <p className="font-medium text-gray-900">{store.store_name}</p>
                              <p className="text-sm text-gray-500">{store.store_slug}</p>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="text-sm font-semibold text-gray-900">
                              {formatPrice(store.total_revenue)}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="text-sm text-gray-900">{store.order_count}</span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="text-sm text-gray-900">{store.product_count}</span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="text-sm text-gray-900">
                              {formatPrice(store.average_order_value)}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                store.is_active
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {store.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                          No store data available
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Top Products Table */}
            <div className="bg-white rounded-lg shadow">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Package className="w-5 h-5 text-green-600" />
                  Top-Selling Products
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Rank
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Product
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Store
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Quantity Sold
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Revenue
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Orders
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {products.length > 0 ? (
                      products.map((product, index) => (
                        <tr key={product.product_id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              {index < 3 && <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />}
                              <span className="text-sm font-medium text-gray-900">#{index + 1}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <p className="font-medium text-gray-900">{product.product_name}</p>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm text-gray-600">{product.store_name}</p>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="text-sm font-semibold text-gray-900">
                              {product.total_quantity_sold}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="text-sm text-gray-900">
                              {formatPrice(product.total_revenue)}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="text-sm text-gray-900">{product.order_count}</span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                          No product data available
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
