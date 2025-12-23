'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Search, Filter, Mail, Phone, ShoppingBag, DollarSign, Users } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { ar, fr } from 'date-fns/locale'
import { Customer } from '@/app/actions/customers'

/**
 * Customers List Props
 */
interface CustomersListProps {
  customers: Customer[]        // Array of customers to display
  storeSlug: string            // Store slug for links
  locale?: string              // Language locale (ar/fr)
  currentSearch?: string       // Current search query (for form default)
  currentSegment?: string      // Current segment filter (for form default)
}

/**
 * Segment badge color mapping
 *
 * Each customer segment has a distinct color for visual identification.
 */
const SEGMENT_COLORS: Record<Customer['segment'], string> = {
  new: 'bg-green-100 text-green-800',         // New customers (bright green)
  returning: 'bg-blue-100 text-blue-800',     // Returning customers (blue)
  vip: 'bg-amber-100 text-amber-800',         // VIP customers (gold)
  'at-risk': 'bg-red-100 text-red-800'        // At-risk customers (red warning)
}

/**
 * Segment labels in multiple languages
 */
const SEGMENT_LABELS: Record<Customer['segment'], { ar: string; fr: string }> = {
  new: { ar: 'جديد', fr: 'Nouveau' },
  returning: { ar: 'متكرر', fr: 'Régulier' },
  vip: { ar: 'VIP', fr: 'VIP' },
  'at-risk': { ar: 'معرض للخطر', fr: 'À Risque' }
}

/**
 * Format currency in Algerian Dinar
 */
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ar-DZ', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount) + ' DZD'
}

/**
 * Customers List Component
 *
 * Displays a filterable, searchable table of customers with their statistics.
 * Features:
 * - Search by name, email, or phone
 * - Filter by customer segment (all, new, returning, VIP, at-risk)
 * - Sort by total spent (default: highest first)
 * - Color-coded segment badges
 * - Links to individual customer detail pages
 * - Empty state when no customers found
 * - RTL support for Arabic
 *
 * @example
 * <CustomersList
 *   customers={customersArray}
 *   storeSlug="ahmed-grocery"
 *   locale="ar"
 *   currentSearch=""
 *   currentSegment="all"
 * />
 */
export default function CustomersList({
  customers,
  storeSlug,
  locale = 'ar',
  currentSearch = '',
  currentSegment = 'all'
}: CustomersListProps) {
  const isRTL = locale === 'ar'
  const dateLocale = locale === 'ar' ? ar : fr

  // Local state for real-time search (optional - can use URL params only)
  const [searchQuery, setSearchQuery] = useState(currentSearch)

  // Labels for UI elements
  const labels = {
    title: locale === 'ar' ? 'قائمة العملاء' : 'Liste des Clients',
    search: locale === 'ar' ? 'بحث...' : 'Rechercher...',
    searchPlaceholder: locale === 'ar' ? 'البحث بالاسم، البريد الإلكتروني أو الهاتف' : 'Rechercher par nom, email ou téléphone',
    filter: locale === 'ar' ? 'تصفية' : 'Filtrer',
    all: locale === 'ar' ? 'الكل' : 'Tous',
    customer: locale === 'ar' ? 'العميل' : 'Client',
    segment: locale === 'ar' ? 'الفئة' : 'Segment',
    orders: locale === 'ar' ? 'الطلبات' : 'Commandes',
    spent: locale === 'ar' ? 'المبلغ المنفق' : 'Dépensé',
    avgOrder: locale === 'ar' ? 'متوسط الطلب' : 'Moy. Commande',
    lastOrder: locale === 'ar' ? 'آخر طلب' : 'Dernière Commande',
    noCustomers: locale === 'ar' ? 'لا يوجد عملاء' : 'Aucun client',
    noResults: locale === 'ar' ? 'لم يتم العثور على نتائج' : 'Aucun résultat trouvé',
    tryDifferentSearch: locale === 'ar' ? 'جرب بحثًا أو تصفية مختلفة' : 'Essayez une recherche ou un filtre différent'
  }

  // Segment filter options
  const segmentOptions = [
    { value: 'all', label: labels.all },
    { value: 'new', label: SEGMENT_LABELS.new[locale === 'ar' ? 'ar' : 'fr'] },
    { value: 'returning', label: SEGMENT_LABELS.returning[locale === 'ar' ? 'ar' : 'fr'] },
    { value: 'vip', label: SEGMENT_LABELS.vip[locale === 'ar' ? 'ar' : 'fr'] },
    { value: 'at-risk', label: SEGMENT_LABELS['at-risk'][locale === 'ar' ? 'ar' : 'fr'] }
  ]

  return (
    <div className="bg-white rounded-lg shadow border border-gray-200">
      {/* Header with search and filter */}
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">{labels.title}</h2>

        {/* Search and Filter Form */}
        <form
          method="GET"
          className={`flex flex-col sm:flex-row gap-4 ${isRTL ? 'sm:flex-row-reverse' : ''}`}
        >
          {/* Search Input */}
          <div className="flex-1 relative">
            <Search className={`absolute top-3 ${isRTL ? 'right-3' : 'left-3'} w-5 h-5 text-gray-400`} />
            <input
              type="text"
              name="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={labels.searchPlaceholder}
              className={`w-full ${isRTL ? 'pr-10 pl-4' : 'pl-10 pr-4'} py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500`}
            />
          </div>

          {/* Segment Filter */}
          <div className="relative">
            <Filter className={`absolute top-3 ${isRTL ? 'right-3' : 'left-3'} w-5 h-5 text-gray-400`} />
            <select
              name="segment"
              defaultValue={currentSegment}
              className={`${isRTL ? 'pr-10 pl-4' : 'pl-10 pr-4'} py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white`}
            >
              {segmentOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            {labels.search}
          </button>
        </form>
      </div>

      {/* Customers Table */}
      {customers.length === 0 ? (
        // Empty State
        <div className="p-12 text-center">
          <Users className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {currentSearch || currentSegment !== 'all' ? labels.noResults : labels.noCustomers}
          </h3>
          {(currentSearch || currentSegment !== 'all') && (
            <p className="text-gray-600 mb-4">{labels.tryDifferentSearch}</p>
          )}
        </div>
      ) : (
        // Customers Table
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className={`px-6 py-3 text-${isRTL ? 'right' : 'left'} text-xs font-medium text-gray-500 uppercase tracking-wider`}>
                  {labels.customer}
                </th>
                <th className={`px-6 py-3 text-${isRTL ? 'right' : 'left'} text-xs font-medium text-gray-500 uppercase tracking-wider`}>
                  {labels.segment}
                </th>
                <th className={`px-6 py-3 text-${isRTL ? 'right' : 'left'} text-xs font-medium text-gray-500 uppercase tracking-wider`}>
                  {labels.orders}
                </th>
                <th className={`px-6 py-3 text-${isRTL ? 'right' : 'left'} text-xs font-medium text-gray-500 uppercase tracking-wider`}>
                  {labels.spent}
                </th>
                <th className={`px-6 py-3 text-${isRTL ? 'right' : 'left'} text-xs font-medium text-gray-500 uppercase tracking-wider`}>
                  {labels.avgOrder}
                </th>
                <th className={`px-6 py-3 text-${isRTL ? 'right' : 'left'} text-xs font-medium text-gray-500 uppercase tracking-wider`}>
                  {labels.lastOrder}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {customers.map((customer) => (
                <tr
                  key={customer.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  {/* Customer Info */}
                  <td className="px-6 py-4">
                    <Link
                      href={`/stores/${storeSlug}/admin/customers/${customer.id}?locale=${locale}`}
                      className="block hover:text-blue-600"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                          {(customer.full_name || customer.email)[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">
                            {customer.full_name || customer.email}
                          </p>
                          <div className="flex items-center gap-3 text-sm text-gray-600">
                            <span className="flex items-center gap-1">
                              <Mail className="w-3 h-3" />
                              {customer.email}
                            </span>
                            {customer.phone && (
                              <span className="flex items-center gap-1">
                                <Phone className="w-3 h-3" />
                                {customer.phone}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </Link>
                  </td>

                  {/* Segment Badge */}
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${SEGMENT_COLORS[customer.segment]}`}
                    >
                      {SEGMENT_LABELS[customer.segment][locale === 'ar' ? 'ar' : 'fr']}
                    </span>
                  </td>

                  {/* Orders Count */}
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-gray-900">
                      <ShoppingBag className="w-4 h-4 text-gray-400" />
                      <span className="font-medium">{customer.totalOrders}</span>
                    </div>
                  </td>

                  {/* Total Spent */}
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-gray-900">
                      <DollarSign className="w-4 h-4 text-gray-400" />
                      <span className="font-semibold">{formatCurrency(customer.totalSpent)}</span>
                    </div>
                  </td>

                  {/* Average Order Value */}
                  <td className="px-6 py-4 text-gray-600">
                    {formatCurrency(customer.averageOrderValue)}
                  </td>

                  {/* Last Order Date */}
                  <td className="px-6 py-4 text-gray-600 text-sm">
                    {customer.lastOrderDate
                      ? formatDistanceToNow(new Date(customer.lastOrderDate), {
                          addSuffix: true,
                          locale: dateLocale
                        })
                      : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer with count */}
      {customers.length > 0 && (
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
          <p className="text-sm text-gray-600">
            {locale === 'ar'
              ? `عرض ${customers.length} عميل`
              : `Affichage de ${customers.length} client${customers.length > 1 ? 's' : ''}`}
          </p>
        </div>
      )}
    </div>
  )
}
