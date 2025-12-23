/**
 * Global Admin - Financial Management Dashboard
 *
 * Platform revenue tracking, subscription management, invoices, and analytics.
 * Only accessible by platform administrators (global admins).
 *
 * Route: /admin/financials
 *
 * Features:
 * - Revenue overview and statistics
 * - Monthly revenue chart
 * - Active subscriptions list
 * - Recent transactions
 * - Invoice management
 * - Subscription plan management
 *
 * Sections:
 * - Dashboard Stats Cards (revenue, subscriptions, invoices)
 * - Revenue Chart (12-month trend)
 * - Subscriptions Table (filterable by status)
 * - Recent Transactions Table
 * - Quick Actions (create invoice, manage plans)
 */

import { createServerClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import {
  DollarSign,
  TrendingUp,
  Users,
  FileText,
  AlertCircle,
  Calendar,
  CreditCard,
  Package
} from 'lucide-react'
import {
  getDashboardStats,
  getRevenueSummary,
  getStoreSubscriptions,
  getPlatformTransactions,
  type StoreSubscription,
  type PlatformTransaction
} from '@/app/actions/platform-financials'

export default async function FinancialsDashboardPage() {
  const supabase = await createServerClient()

  // Check authentication
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/admin')
  }

  // Check if user is global admin
  const { data: profile } = await supabase
    .from('profiles')
    .select('is_global_admin')
    .eq('id', user.id)
    .single()

  if (!profile?.is_global_admin) {
    redirect('/admin')
  }

  // Fetch dashboard data
  const [
    statsResult,
    revenueSummaryResult,
    subscriptionsResult,
    transactionsResult
  ] = await Promise.all([
    getDashboardStats(),
    getRevenueSummary(),
    getStoreSubscriptions({ status: 'active' }),
    getPlatformTransactions()
  ])

  const stats = statsResult.data
  const revenueSummary = revenueSummaryResult.data || []
  const subscriptions = (subscriptionsResult.data || []).slice(0, 10) // Recent 10
  const transactions = (transactionsResult.data || []).slice(0, 10) // Recent 10

  // Helper function to format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-DZ', {
      style: 'decimal',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
  }

  // Helper function to format date
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  // Status badge helper
  const getStatusBadge = (status: string) => {
    const badges = {
      active: 'bg-green-100 text-green-800',
      trial: 'bg-blue-100 text-blue-800',
      past_due: 'bg-yellow-100 text-yellow-800',
      cancelled: 'bg-red-100 text-red-800',
      expired: 'bg-gray-100 text-gray-800',
      completed: 'bg-green-100 text-green-800',
      pending: 'bg-yellow-100 text-yellow-800',
      failed: 'bg-red-100 text-red-800',
      refunded: 'bg-purple-100 text-purple-800'
    }
    return badges[status as keyof typeof badges] || 'bg-gray-100 text-gray-800'
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Financial Management</h1>
              <p className="mt-1 text-gray-600">Platform revenue and subscription management</p>
            </div>
            <div className="flex gap-3">
              <Link
                href="/admin/financials/plans"
                className="inline-flex items-center px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              >
                <Package className="w-5 h-5 mr-2" />
                Manage Plans
              </Link>
              <Link
                href="/admin/financials/invoices/new"
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <FileText className="w-5 h-5 mr-2" />
                New Invoice
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Total Revenue */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-green-100 rounded-lg">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
            </div>
            <h3 className="text-sm font-medium text-gray-600 mb-1">Total Revenue</h3>
            <p className="text-2xl font-bold text-gray-900">
              {formatCurrency(stats?.totalRevenue || 0)} DZD
            </p>
          </div>

          {/* Monthly Revenue */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-blue-100 rounded-lg">
                <TrendingUp className="w-6 h-6 text-blue-600" />
              </div>
            </div>
            <h3 className="text-sm font-medium text-gray-600 mb-1">Monthly Revenue</h3>
            <p className="text-2xl font-bold text-gray-900">
              {formatCurrency(stats?.monthlyRevenue || 0)} DZD
            </p>
          </div>

          {/* Active Subscriptions */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-purple-100 rounded-lg">
                <Users className="w-6 h-6 text-purple-600" />
              </div>
            </div>
            <h3 className="text-sm font-medium text-gray-600 mb-1">Active Subscriptions</h3>
            <p className="text-2xl font-bold text-gray-900">{stats?.activeSubscriptions || 0}</p>
            <p className="text-xs text-gray-500 mt-1">of {stats?.totalStores || 0} total stores</p>
          </div>

          {/* Pending Invoices */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-yellow-100 rounded-lg">
                <FileText className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
            <h3 className="text-sm font-medium text-gray-600 mb-1">Pending Invoices</h3>
            <p className="text-2xl font-bold text-gray-900">{stats?.pendingInvoices || 0}</p>
            {(stats?.overdueInvoices || 0) > 0 && (
              <div className="flex items-center gap-1 mt-2 text-xs text-red-600">
                <AlertCircle className="w-3 h-3" />
                {stats?.overdueInvoices} overdue
              </div>
            )}
          </div>
        </div>

        {/* Revenue Chart */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Revenue Trend (Last 12 Months)</h2>
          <div className="space-y-4">
            {revenueSummary.map((month) => (
              <div key={month.month} className="flex items-center gap-4">
                <div className="w-32 text-sm text-gray-600">
                  {new Date(month.month).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' })}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-gray-200 rounded-full h-8 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-green-500 to-green-600 flex items-center justify-end pr-3"
                        style={{
                          width: `${Math.min(100, (month.total_revenue / Math.max(...revenueSummary.map(m => m.total_revenue))) * 100)}%`
                        }}
                      >
                        <span className="text-xs text-white font-medium">
                          {formatCurrency(month.total_revenue)} DZD
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-4 mt-1 text-xs text-gray-500">
                    <span>{month.active_stores} stores</span>
                    <span>{month.transaction_count} transactions</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Active Subscriptions Table */}
        <div className="bg-white rounded-lg shadow mb-8">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Active Subscriptions</h2>
            <Link
              href="/admin/financials/subscriptions"
              className="text-sm text-blue-600 hover:text-blue-700"
            >
              View All
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Store</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Plan</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Next Billing</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {subscriptions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                      No active subscriptions
                    </td>
                  </tr>
                ) : (
                  subscriptions.map((sub: StoreSubscription) => (
                    <tr key={sub.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {sub.tenants?.name || 'Unknown Store'}
                            </div>
                            <div className="text-sm text-gray-500">{sub.tenants?.slug}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{sub.subscription_plans?.name}</div>
                        <div className="text-xs text-gray-500">{sub.billing_cycle}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatCurrency(sub.amount)} DZD
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1 text-sm text-gray-900">
                          <Calendar className="w-4 h-4 text-gray-400" />
                          {formatDate(sub.next_billing_date)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs rounded-full ${getStatusBadge(sub.status)}`}>
                          {sub.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Transactions Table */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Recent Transactions</h2>
            <Link
              href="/admin/financials/transactions"
              className="text-sm text-blue-600 hover:text-blue-700"
            >
              View All
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Store</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                      No transactions yet
                    </td>
                  </tr>
                ) : (
                  transactions.map((txn: PlatformTransaction) => (
                    <tr key={txn.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatDate(txn.payment_date)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {txn.tenants?.name || 'Unknown Store'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <CreditCard className="w-4 h-4 text-gray-400" />
                          <span className="text-sm text-gray-600">
                            {txn.transaction_type.replace('_', ' ')}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {txn.amount >= 0 ? '+' : ''}{formatCurrency(txn.amount)} DZD
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs rounded-full ${getStatusBadge(txn.status)}`}>
                          {txn.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

export async function generateMetadata() {
  return {
    title: 'Financial Management - Global Admin',
    description: 'Platform revenue tracking and subscription management',
  }
}
