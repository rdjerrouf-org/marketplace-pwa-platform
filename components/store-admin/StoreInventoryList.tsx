'use client'

import { useState } from 'react'
import {
  Package,
  Search,
  Filter,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Edit3,
  History,
  CheckCircle,
  XCircle
} from 'lucide-react'
import { Database } from '@/lib/supabase/types'
import { StockAdjustmentModal } from './StockAdjustmentModal'

type DbTenant = Database['public']['Tables']['tenants']['Row']

interface Product {
  id: string
  name: string
  name_ar: string | null
  name_fr: string | null
  sku: string | null
  stock_quantity: number
  low_stock_threshold: number
  unit: string
  image_url: string | null
  is_active: boolean
}

interface InventoryTransaction {
  id: string
  transaction_type: string
  quantity_change: number
  quantity_after: number
  reason: string | null
  reason_ar: string | null
  reason_fr: string | null
  notes: string | null
  created_at: string
  product_id: string
  created_by: string | null
}

interface StoreInventoryListProps {
  products: Product[]
  recentTransactions: InventoryTransaction[]
  tenant: DbTenant
  locale?: 'fr' | 'ar'
  statusFilter?: 'all' | 'low_stock' | 'out_of_stock'
  canManageInventory?: boolean
}

export function StoreInventoryList({
  products,
  recentTransactions,
  tenant,
  locale = 'ar',
  statusFilter = 'all',
  canManageInventory = true
}: StoreInventoryListProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedStatus, setSelectedStatus] = useState(statusFilter)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [showAdjustmentModal, setShowAdjustmentModal] = useState(false)
  const [showTransactions, setShowTransactions] = useState(false)
  const isRTL = locale === 'ar'

  const statusOptions = [
    { value: 'all', label: locale === 'ar' ? 'كل المنتجات' : 'Tous les produits' },
    { value: 'low_stock', label: locale === 'ar' ? 'مخزون منخفض' : 'Stock faible' },
    { value: 'out_of_stock', label: locale === 'ar' ? 'نفذ من المخزون' : 'En rupture' }
  ]

  const t = {
    title: locale === 'ar' ? 'إدارة المخزون' : 'Gestion des stocks',
    description: locale === 'ar'
      ? `إدارة مخزون المنتجات في متجر ${tenant.name_ar || tenant.name}`
      : `Gérez l'inventaire des produits du magasin ${tenant.name_fr || tenant.name}`,
    search: locale === 'ar' ? 'البحث في المنتجات...' : 'Rechercher des produits...',
    filter: locale === 'ar' ? 'تصفية' : 'Filtrer',
    showing: locale === 'ar' ? 'عرض' : 'Affichage de',
    of: locale === 'ar' ? 'من أصل' : 'sur',
    products: locale === 'ar' ? 'منتج' : 'produits',
    product: locale === 'ar' ? 'المنتج' : 'Produit',
    sku: locale === 'ar' ? 'رمز المنتج' : 'SKU',
    currentStock: locale === 'ar' ? 'المخزون الحالي' : 'Stock actuel',
    threshold: locale === 'ar' ? 'الحد الأدنى' : 'Seuil',
    status: locale === 'ar' ? 'الحالة' : 'Statut',
    actions: locale === 'ar' ? 'الإجراءات' : 'Actions',
    adjust: locale === 'ar' ? 'تعديل' : 'Ajuster',
    lowStock: locale === 'ar' ? 'مخزون منخفض' : 'Stock faible',
    outOfStock: locale === 'ar' ? 'نفذ من المخزون' : 'En rupture',
    inStock: locale === 'ar' ? 'متوفر' : 'En stock',
    noProducts: locale === 'ar' ? 'لا توجد منتجات' : 'Aucun produit',
    noProductsDesc: locale === 'ar'
      ? 'لا توجد منتجات تطابق معايير البحث الحالية'
      : 'Aucun produit ne correspond aux critères de recherche actuels',
    recentTransactions: locale === 'ar' ? 'العمليات الأخيرة' : 'Transactions récentes',
    hideTransactions: locale === 'ar' ? 'إخفاء العمليات' : 'Masquer les transactions',
    showTransactions: locale === 'ar' ? 'عرض العمليات' : 'Afficher les transactions',
    transactionType: locale === 'ar' ? 'نوع العملية' : 'Type',
    change: locale === 'ar' ? 'التغيير' : 'Changement',
    after: locale === 'ar' ? 'بعد' : 'Après',
    reason: locale === 'ar' ? 'السبب' : 'Raison',
    date: locale === 'ar' ? 'التاريخ' : 'Date',
    // Transaction types
    purchase: locale === 'ar' ? 'شراء' : 'Achat',
    sale: locale === 'ar' ? 'بيع' : 'Vente',
    return: locale === 'ar' ? 'إرجاع' : 'Retour',
    adjustment: locale === 'ar' ? 'تعديل' : 'Ajustement',
    damage: locale === 'ar' ? 'تلف' : 'Dommage',
    expiry: locale === 'ar' ? 'انتهاء صلاحية' : 'Expiration',
    transfer: locale === 'ar' ? 'نقل' : 'Transfert',
    restock: locale === 'ar' ? 'إعادة تخزين' : 'Réappro.'
  }

  const getTransactionTypeLabel = (type: string): string => {
    const types: Record<string, string> = {
      purchase: t.purchase,
      sale: t.sale,
      return: t.return,
      adjustment: t.adjustment,
      damage: t.damage,
      expiry: t.expiry,
      transfer: t.transfer,
      restock: t.restock
    }
    return types[type] || type
  }

  const getStockStatus = (product: Product) => {
    if (product.stock_quantity === 0) return 'out_of_stock'
    if (product.stock_quantity <= product.low_stock_threshold) return 'low_stock'
    return 'in_stock'
  }

  const getStockStatusBadge = (product: Product) => {
    const status = getStockStatus(product)

    if (status === 'out_of_stock') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded">
          <XCircle className="w-3 h-3" />
          {t.outOfStock}
        </span>
      )
    }

    if (status === 'low_stock') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded">
          <AlertTriangle className="w-3 h-3" />
          {t.lowStock}
        </span>
      )
    }

    return (
      <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded">
        <CheckCircle className="w-3 h-3" />
        {t.inStock}
      </span>
    )
  }

  const filteredProducts = products.filter(product => {
    const productName = locale === 'ar' ? (product.name_ar || product.name) : (product.name_fr || product.name)
    const matchesSearch =
      productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (product.sku && product.sku.toLowerCase().includes(searchTerm.toLowerCase()))

    let matchesStatus = true
    if (selectedStatus === 'low_stock') {
      matchesStatus = product.stock_quantity > 0 && product.stock_quantity <= product.low_stock_threshold
    } else if (selectedStatus === 'out_of_stock') {
      matchesStatus = product.stock_quantity === 0
    }

    return matchesSearch && matchesStatus
  })

  const handleAdjustStock = (product: Product) => {
    setSelectedProduct(product)
    setShowAdjustmentModal(true)
  }

  // Calculate inventory stats
  const totalProducts = products.length
  const lowStockCount = products.filter(p => getStockStatus(p) === 'low_stock').length
  const outOfStockCount = products.filter(p => getStockStatus(p) === 'out_of_stock').length

  return (
    <div className={`${isRTL ? 'text-right' : 'text-left'}`}>
      {/* Header */}
      <div className="mb-8">
        <div className={`flex items-center gap-3 mb-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <Package className="w-8 h-8 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900">{t.title}</h1>
        </div>
        <p className="text-gray-600">{t.description}</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow border border-gray-200 p-4">
          <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
            <div>
              <p className="text-sm text-gray-600">{t.products}</p>
              <p className="text-2xl font-bold text-gray-900">{totalProducts}</p>
            </div>
            <Package className="w-8 h-8 text-blue-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow border border-gray-200 p-4">
          <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
            <div>
              <p className="text-sm text-gray-600">{t.lowStock}</p>
              <p className="text-2xl font-bold text-yellow-600">{lowStockCount}</p>
            </div>
            <AlertTriangle className="w-8 h-8 text-yellow-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow border border-gray-200 p-4">
          <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
            <div>
              <p className="text-sm text-gray-600">{t.outOfStock}</p>
              <p className="text-2xl font-bold text-red-600">{outOfStockCount}</p>
            </div>
            <XCircle className="w-8 h-8 text-red-500" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className={`flex flex-col sm:flex-row gap-4 mb-6 ${isRTL ? 'sm:flex-row-reverse' : ''}`}>
        {/* Search */}
        <div className="relative flex-1">
          <Search className={`absolute top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 ${isRTL ? 'right-3' : 'left-3'}`} />
          <input
            type="text"
            placeholder={t.search}
            className={`w-full py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isRTL ? 'pr-10 pl-4 text-right' : 'pl-10 pr-4'}`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            dir={isRTL ? 'rtl' : 'ltr'}
          />
        </div>

        {/* Status Filter */}
        <div className="relative">
          <Filter className={`absolute top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 ${isRTL ? 'right-3' : 'left-3'}`} />
          <select
            className={`py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white ${isRTL ? 'pr-10 pl-4 text-right' : 'pl-10 pr-4'}`}
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value as 'all' | 'low_stock' | 'out_of_stock')}
          >
            {statusOptions.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Products Count */}
      <div className="mb-4">
        <p className="text-sm text-gray-600">
          {t.showing} {filteredProducts.length} {t.of} {totalProducts} {t.products}
        </p>
      </div>

      {/* Inventory Table */}
      <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden mb-6">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className={`px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider ${isRTL ? 'text-right' : 'text-left'}`}>
                  {t.product}
                </th>
                <th className={`px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider ${isRTL ? 'text-right' : 'text-left'}`}>
                  {t.sku}
                </th>
                <th className={`px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider ${isRTL ? 'text-right' : 'text-left'}`}>
                  {t.currentStock}
                </th>
                <th className={`px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider ${isRTL ? 'text-right' : 'text-left'}`}>
                  {t.threshold}
                </th>
                <th className={`px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider ${isRTL ? 'text-right' : 'text-left'}`}>
                  {t.status}
                </th>
                {canManageInventory && (
                  <th className={`px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider ${isRTL ? 'text-right' : 'text-left'}`}>
                    {t.actions}
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredProducts.length > 0 ? (
                filteredProducts.map((product) => {
                  const productName = locale === 'ar' ? (product.name_ar || product.name) : (product.name_fr || product.name)
                  const stockStatus = getStockStatus(product)

                  return (
                    <tr key={product.id} className={`hover:bg-gray-50 ${!product.is_active ? 'opacity-60' : ''}`}>
                      <td className={`px-6 py-4 whitespace-nowrap ${isRTL ? 'text-right' : 'text-left'}`}>
                        <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                          {product.image_url && (
                            <img
                              src={product.image_url}
                              alt={productName}
                              className="w-10 h-10 rounded object-cover"
                            />
                          )}
                          <div>
                            <div className="text-sm font-medium text-gray-900">{productName}</div>
                            {!product.is_active && (
                              <div className="text-xs text-gray-500">
                                ({locale === 'ar' ? 'غير نشط' : 'Inactif'})
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm text-gray-600 ${isRTL ? 'text-right' : 'text-left'}`}>
                        {product.sku || '-'}
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap ${isRTL ? 'text-right' : 'text-left'}`}>
                        <span className={`text-lg font-semibold ${
                          stockStatus === 'out_of_stock' ? 'text-red-600' :
                          stockStatus === 'low_stock' ? 'text-yellow-600' :
                          'text-green-600'
                        }`}>
                          {product.stock_quantity}
                        </span>
                        <span className="text-sm text-gray-500 ml-1">{product.unit}</span>
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm text-gray-600 ${isRTL ? 'text-right' : 'text-left'}`}>
                        {product.low_stock_threshold} {product.unit}
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap ${isRTL ? 'text-right' : 'text-left'}`}>
                        {getStockStatusBadge(product)}
                      </td>
                      {canManageInventory && (
                        <td className={`px-6 py-4 whitespace-nowrap ${isRTL ? 'text-right' : 'text-left'}`}>
                          <button
                            onClick={() => handleAdjustStock(product)}
                            className="inline-flex items-center gap-1 px-3 py-1 text-sm text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                            {t.adjust}
                          </button>
                        </td>
                      )}
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={canManageInventory ? 6 : 5} className="px-6 py-12 text-center">
                    <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">{t.noProducts}</h3>
                    <p className="text-gray-500">{t.noProductsDesc}</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white rounded-lg shadow border border-gray-200 p-6">
        <div className={`flex items-center justify-between mb-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
            <History className="w-5 h-5 text-gray-700" />
            <h2 className="text-xl font-semibold text-gray-900">{t.recentTransactions}</h2>
          </div>
          <button
            onClick={() => setShowTransactions(!showTransactions)}
            className="text-sm text-blue-600 hover:text-blue-700"
          >
            {showTransactions ? t.hideTransactions : t.showTransactions}
          </button>
        </div>

        {showTransactions && (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className={`px-4 py-2 text-xs font-medium text-gray-500 uppercase ${isRTL ? 'text-right' : 'text-left'}`}>
                    {t.product}
                  </th>
                  <th className={`px-4 py-2 text-xs font-medium text-gray-500 uppercase ${isRTL ? 'text-right' : 'text-left'}`}>
                    {t.transactionType}
                  </th>
                  <th className={`px-4 py-2 text-xs font-medium text-gray-500 uppercase ${isRTL ? 'text-right' : 'text-left'}`}>
                    {t.change}
                  </th>
                  <th className={`px-4 py-2 text-xs font-medium text-gray-500 uppercase ${isRTL ? 'text-right' : 'text-left'}`}>
                    {t.after}
                  </th>
                  <th className={`px-4 py-2 text-xs font-medium text-gray-500 uppercase ${isRTL ? 'text-right' : 'text-left'}`}>
                    {t.reason}
                  </th>
                  <th className={`px-4 py-2 text-xs font-medium text-gray-500 uppercase ${isRTL ? 'text-right' : 'text-left'}`}>
                    {t.date}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {recentTransactions.slice(0, 10).map((transaction) => {
                  const product = products.find(p => p.id === transaction.product_id)
                  const productName = product
                    ? (locale === 'ar' ? (product.name_ar || product.name) : (product.name_fr || product.name))
                    : 'Unknown'
                  const reason = locale === 'ar'
                    ? (transaction.reason_ar || transaction.reason)
                    : (transaction.reason_fr || transaction.reason)

                  return (
                    <tr key={transaction.id} className="hover:bg-gray-50">
                      <td className={`px-4 py-3 text-sm text-gray-900 ${isRTL ? 'text-right' : 'text-left'}`}>
                        {productName}
                      </td>
                      <td className={`px-4 py-3 text-sm ${isRTL ? 'text-right' : 'text-left'}`}>
                        <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                          {getTransactionTypeLabel(transaction.transaction_type)}
                        </span>
                      </td>
                      <td className={`px-4 py-3 text-sm font-medium ${isRTL ? 'text-right' : 'text-left'}`}>
                        <span className={`flex items-center gap-1 ${isRTL ? 'flex-row-reverse justify-end' : ''} ${
                          transaction.quantity_change > 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {transaction.quantity_change > 0 ? (
                            <TrendingUp className="w-4 h-4" />
                          ) : (
                            <TrendingDown className="w-4 h-4" />
                          )}
                          {transaction.quantity_change > 0 ? '+' : ''}{transaction.quantity_change}
                        </span>
                      </td>
                      <td className={`px-4 py-3 text-sm text-gray-900 ${isRTL ? 'text-right' : 'text-left'}`}>
                        {transaction.quantity_after}
                      </td>
                      <td className={`px-4 py-3 text-sm text-gray-600 ${isRTL ? 'text-right' : 'text-left'}`}>
                        {reason || '-'}
                      </td>
                      <td className={`px-4 py-3 text-sm text-gray-500 ${isRTL ? 'text-right' : 'text-left'}`}>
                        {new Date(transaction.created_at).toLocaleDateString(
                          locale === 'ar' ? 'ar-DZ' : 'fr-FR',
                          { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Stock Adjustment Modal */}
      {showAdjustmentModal && selectedProduct && (
        <StockAdjustmentModal
          product={selectedProduct}
          tenantSlug={tenant.slug}
          locale={locale}
          onClose={() => {
            setShowAdjustmentModal(false)
            setSelectedProduct(null)
          }}
        />
      )}
    </div>
  )
}
