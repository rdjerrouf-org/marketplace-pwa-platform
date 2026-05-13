'use server'

import { createServerActionClient } from '@/lib/supabase/server'

/**
 * Export Actions
 *
 * Server actions for exporting store data to CSV format.
 * Supports customers, orders, products, and analytics exports.
 * All exports are tenant-scoped and permission-checked.
 */

/**
 * CSV Utility Functions
 */

/**
 * Escape CSV Field
 *
 * Properly escapes a field value for CSV format:
 * - Wraps in quotes if contains comma, quote, or newline
 * - Doubles any internal quotes (RFC 4180 standard)
 * - Handles null/undefined values as empty strings
 *
 * @param value - The field value to escape
 * @returns Escaped CSV field value
 *
 * @example
 * escapeCSVField('John, Doe') → '"John, Doe"'
 * escapeCSVField('Say "Hello"') → '"Say ""Hello"""'
 */
function escapeCSVField(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return ''

  const stringValue = String(value)

  // Check if value needs quoting (contains comma, quote, or newline)
  if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
    // Double any internal quotes and wrap in quotes
    return `"${stringValue.replace(/"/g, '""')}"`
  }

  return stringValue
}

/**
 * Generate CSV String
 *
 * Converts an array of objects to CSV format with headers.
 *
 * @param data - Array of objects to convert
 * @param headers - Column headers (keys must match object properties)
 * @returns CSV string with headers and data rows
 *
 * @example
 * const data = [{ name: 'John', age: 30 }, { name: 'Jane', age: 25 }]
 * const headers = { name: 'Name', age: 'Age' }
 * const csv = generateCSV(data, headers)
 * // Returns:
 * // Name,Age
 * // John,30
 * // Jane,25
 */
function generateCSV(data: Record<string, unknown>[], headers: Record<string, string>): string {
  if (data.length === 0) {
    return Object.values(headers).join(',')
  }

  // Header row
  const headerRow = Object.values(headers).map(escapeCSVField).join(',')

  // Data rows
  const dataRows = data.map(row => {
    return Object.keys(headers)
      .map(key => escapeCSVField(row[key] as string | number | boolean | null | undefined))
      .join(',')
  })

  return [headerRow, ...dataRows].join('\n')
}

/**
 * Format Currency
 *
 * Formats an integer amount as DZD for CSV export.
 * Uses simple format without thousand separators for Excel compatibility.
 *
 * @param amount - Amount in whole dinars
 * @returns Formatted string (e.g., "1500 DZD")
 */
function formatCurrency(amount: number): string {
  return `${amount} DZD`
}

/**
 * Export Customers to CSV
 *
 * Exports all customers for a store with their statistics.
 * Includes: name, email, phone, segment, order count, total spent, avg order value, last order date.
 *
 * @param tenantId - Store's tenant ID
 * @param locale - Language locale for column headers (ar/fr)
 * @returns CSV string or error
 *
 * @example
 * const { data, error } = await exportCustomersToCSV('tenant-123', 'ar')
 * if (data) {
 *   // Create download link with CSV data
 * }
 */
export async function exportCustomersToCSV(
  tenantId: string,
  locale: string = 'ar'
): Promise<{ data: string | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Fetch all orders with customer info (stored directly on order for export)
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select(`
        id,
        user_id,
        total,
        created_at,
        customer_name,
        customer_email,
        customer_phone
      `)
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })

    if (ordersError) throw ordersError
    if (!orders || orders.length === 0) {
      return { data: null, error: 'No customers found' }
    }

    // Customer aggregate type for grouping orders
    type CustomerAggregate = {
      id: string
      email: string
      full_name: string
      phone: string
      created_at: string
      totalOrders: number
      totalSpent: number
      lastOrderDate: string
    }

    // Group orders by customer (using customer info stored on the order)
    const customersMap = new Map<string, CustomerAggregate>()

    orders.forEach(order => {
      if (!order.user_id) return

      if (!customersMap.has(order.user_id)) {
        customersMap.set(order.user_id, {
          id: order.user_id,
          email: order.customer_email || '',
          full_name: order.customer_name || '',
          phone: order.customer_phone || '',
          created_at: order.created_at ?? new Date().toISOString(),
          totalOrders: 0,
          totalSpent: 0,
          lastOrderDate: order.created_at ?? new Date().toISOString()
        })
      }

      const customer = customersMap.get(order.user_id)!
      customer.totalOrders += 1
      customer.totalSpent += order.total

      // Update last order date if this order is more recent
      const orderDate = order.created_at ?? ''
      if (orderDate && new Date(orderDate) > new Date(customer.lastOrderDate)) {
        customer.lastOrderDate = orderDate
      }
    })

    // Convert to array and calculate additional fields
    const customers = Array.from(customersMap.values()).map(customer => {
      const averageOrderValue = customer.totalOrders > 0
        ? Math.round(customer.totalSpent / customer.totalOrders)
        : 0

      // Calculate segment
      const now = new Date()
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000)
      const createdAt = new Date(customer.created_at)
      const lastOrder = customer.lastOrderDate ? new Date(customer.lastOrderDate) : null

      let segment = 'returning'
      if (customer.totalOrders === 1 && createdAt > thirtyDaysAgo) {
        segment = 'new'
      } else if (lastOrder && lastOrder < sixtyDaysAgo) {
        segment = 'at-risk'
      } else if (customer.totalOrders >= 6) {
        segment = 'vip'
      }

      // Translate segment
      const segmentLabels = {
        new: { ar: 'جديد', fr: 'Nouveau' },
        returning: { ar: 'متكرر', fr: 'Régulier' },
        vip: { ar: 'VIP', fr: 'VIP' },
        'at-risk': { ar: 'معرض للخطر', fr: 'À Risque' }
      }

      return {
        full_name: customer.full_name || customer.email,
        email: customer.email,
        phone: customer.phone,
        segment: segmentLabels[segment as keyof typeof segmentLabels][locale === 'ar' ? 'ar' : 'fr'],
        totalOrders: customer.totalOrders,
        totalSpent: formatCurrency(customer.totalSpent),
        averageOrderValue: formatCurrency(averageOrderValue),
        lastOrderDate: lastOrder ? lastOrder.toLocaleDateString(locale === 'ar' ? 'ar-DZ' : 'fr-FR') : '-',
        created_at: createdAt.toLocaleDateString(locale === 'ar' ? 'ar-DZ' : 'fr-FR')
      }
    })

    // Sort by total spent (highest first)
    customers.sort((a, b) => {
      const aSpent = parseInt(a.totalSpent.replace(/[^\d]/g, ''))
      const bSpent = parseInt(b.totalSpent.replace(/[^\d]/g, ''))
      return bSpent - aSpent
    })

    // Define headers based on locale
    const headers = locale === 'ar' ? {
      full_name: 'الاسم',
      email: 'البريد الإلكتروني',
      phone: 'الهاتف',
      segment: 'الفئة',
      totalOrders: 'عدد الطلبات',
      totalSpent: 'إجمالي المبلغ المنفق',
      averageOrderValue: 'متوسط قيمة الطلب',
      lastOrderDate: 'تاريخ آخر طلب',
      created_at: 'تاريخ التسجيل'
    } : {
      full_name: 'Nom',
      email: 'Email',
      phone: 'Téléphone',
      segment: 'Segment',
      totalOrders: 'Nombre de Commandes',
      totalSpent: 'Total Dépensé',
      averageOrderValue: 'Valeur Moyenne Commande',
      lastOrderDate: 'Dernière Commande',
      created_at: 'Date d\'Inscription'
    }

    const csv = generateCSV(customers, headers)
    return { data: csv, error: null }
  } catch (error) {
    console.error('Error exporting customers:', error)
    return { data: null, error: 'Failed to export customers' }
  }
}

/**
 * Export Orders to CSV
 *
 * Exports all orders for a store with their details.
 * Includes: order number, customer name, status, items count, total, delivery address, date.
 *
 * @param tenantId - Store's tenant ID
 * @param locale - Language locale for column headers (ar/fr)
 * @returns CSV string or error
 *
 * @example
 * const { data, error } = await exportOrdersToCSV('tenant-123', 'fr')
 * if (data) {
 *   // Download CSV file
 * }
 */
export async function exportOrdersToCSV(
  tenantId: string,
  locale: string = 'ar'
): Promise<{ data: string | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Fetch all orders with items count (wilaya/commune stored directly on orders)
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select(`
        id,
        order_number,
        total,
        status,
        created_at,
        delivery_address,
        wilaya,
        commune,
        payment_method,
        customer_name,
        customer_email,
        order_items(count)
      `)
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })

    if (ordersError) throw ordersError
    if (!orders || orders.length === 0) {
      return { data: null, error: 'No orders found' }
    }

    // Status labels
    const statusLabels = {
      pending: { ar: 'قيد الانتظار', fr: 'En attente' },
      confirmed: { ar: 'مؤكد', fr: 'Confirmé' },
      processing: { ar: 'قيد المعالجة', fr: 'En cours' },
      out_for_delivery: { ar: 'قيد التوصيل', fr: 'En livraison' },
      delivered: { ar: 'تم التوصيل', fr: 'Livré' },
      cancelled: { ar: 'ملغي', fr: 'Annulé' }
    }

    // Payment method labels
    const paymentLabels = {
      cash: { ar: 'نقدي عند التسليم', fr: 'Espèces à la livraison' },
      card: { ar: 'بطاقة', fr: 'Carte' }
    }

    // Transform orders for CSV
    const ordersData = orders.map(order => {
      const itemsCount = Array.isArray(order.order_items) ? order.order_items.length : 0

      return {
        order_number: order.order_number,
        customer_name: order.customer_name || '-',
        customer_email: order.customer_email || '-',
        status: statusLabels[order.status as keyof typeof statusLabels]?.[locale === 'ar' ? 'ar' : 'fr'] || order.status,
        payment_method: paymentLabels[order.payment_method as keyof typeof paymentLabels]?.[locale === 'ar' ? 'ar' : 'fr'] || order.payment_method,
        items_count: itemsCount,
        total: formatCurrency(order.total),
        delivery_wilaya: order.wilaya || '-',
        delivery_commune: order.commune || '-',
        delivery_address: order.delivery_address || '-',
        created_at: new Date(order.created_at ?? Date.now()).toLocaleDateString(locale === 'ar' ? 'ar-DZ' : 'fr-FR')
      }
    })

    // Define headers based on locale
    const headers = locale === 'ar' ? {
      order_number: 'رقم الطلب',
      customer_name: 'اسم العميل',
      customer_email: 'البريد الإلكتروني',
      status: 'الحالة',
      payment_method: 'طريقة الدفع',
      items_count: 'عدد العناصر',
      total: 'المجموع',
      delivery_wilaya: 'الولاية',
      delivery_commune: 'البلدية',
      delivery_address: 'عنوان التوصيل',
      created_at: 'تاريخ الطلب'
    } : {
      order_number: 'Numéro de Commande',
      customer_name: 'Nom Client',
      customer_email: 'Email Client',
      status: 'Statut',
      payment_method: 'Méthode de Paiement',
      items_count: 'Nombre d\'Articles',
      total: 'Total',
      delivery_wilaya: 'Wilaya',
      delivery_commune: 'Commune',
      delivery_address: 'Adresse de Livraison',
      created_at: 'Date de Commande'
    }

    const csv = generateCSV(ordersData, headers)
    return { data: csv, error: null }
  } catch (error) {
    console.error('Error exporting orders:', error)
    return { data: null, error: 'Failed to export orders' }
  }
}

/**
 * Export Products to CSV
 *
 * Exports all products for a store with their details.
 * Includes: name, category, price, stock, status, SKU, created date.
 *
 * @param tenantId - Store's tenant ID
 * @param locale - Language locale for column headers and product names (ar/fr)
 * @returns CSV string or error
 *
 * @example
 * const { data, error } = await exportProductsToCSV('tenant-123', 'ar')
 * if (data) {
 *   // Trigger CSV download
 * }
 */
export async function exportProductsToCSV(
  tenantId: string,
  locale: string = 'ar'
): Promise<{ data: string | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Fetch all products with category information
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select(`
        id,
        name,
        name_ar,
        name_fr,
        price,
        stock_quantity,
        is_active,
        created_at,
        categories!inner(
          name,
          name_ar,
          name_fr
        )
      `)
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })

    if (productsError) throw productsError
    if (!products || products.length === 0) {
      return { data: null, error: 'No products found' }
    }

    // Active/inactive labels (products have is_active, not a status field)
    const statusLabels = {
      active: { ar: 'نشط', fr: 'Actif' },
      inactive: { ar: 'غير نشط', fr: 'Inactif' },
      draft: { ar: 'مسودة', fr: 'Brouillon' },
      archived: { ar: 'مؤرشف', fr: 'Archivé' }
    }

    // Transform products for CSV
    const productsData = products.map(product => {
      const category = product.categories
      const productName = locale === 'ar'
        ? (product.name_ar || product.name)
        : (product.name_fr || product.name)
      const categoryName = locale === 'ar'
        ? (category?.name_ar || category?.name || '-')
        : (category?.name_fr || category?.name || '-')

      const statusKey = product.is_active ? 'active' : 'inactive'
      return {
        name: productName,
        category: categoryName,
        price: formatCurrency(product.price),
        stock_quantity: product.stock_quantity,
        status: statusLabels[statusKey][locale === 'ar' ? 'ar' : 'fr'],
        created_at: new Date(product.created_at ?? Date.now()).toLocaleDateString(locale === 'ar' ? 'ar-DZ' : 'fr-FR')
      }
    })

    // Define headers based on locale
    const headers = locale === 'ar' ? {
      name: 'اسم المنتج',
      category: 'الفئة',
      price: 'السعر',
      stock_quantity: 'الكمية المتوفرة',
      status: 'الحالة',
      created_at: 'تاريخ الإضافة'
    } : {
      name: 'Nom du Produit',
      category: 'Catégorie',
      price: 'Prix',
      stock_quantity: 'Stock Disponible',
      status: 'Statut',
      created_at: 'Date d\'Ajout'
    }

    const csv = generateCSV(productsData, headers)
    return { data: csv, error: null }
  } catch (error) {
    console.error('Error exporting products:', error)
    return { data: null, error: 'Failed to export products' }
  }
}

/**
 * Export Analytics to CSV
 *
 * Exports daily sales analytics for a specified date range.
 * Includes: date, revenue, orders count, customers count.
 *
 * @param tenantId - Store's tenant ID
 * @param daysBack - Number of days to include in export (default: 30)
 * @param locale - Language locale for column headers (ar/fr)
 * @returns CSV string or error
 *
 * @example
 * const { data, error } = await exportAnalyticsToCSV('tenant-123', 90, 'fr')
 * if (data) {
 *   // Download analytics report
 * }
 */
export async function exportAnalyticsToCSV(
  tenantId: string,
  daysBack: number = 30,
  locale: string = 'ar'
): Promise<{ data: string | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Calculate date range
    const endDate = new Date()
    const startDate = new Date(endDate.getTime() - daysBack * 24 * 60 * 60 * 1000)

    // Fetch orders in date range
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('id, total, user_id, created_at')
      .eq('tenant_id', tenantId)
      .gte('created_at', startDate.toISOString())
      .lte('created_at', endDate.toISOString())
      .order('created_at', { ascending: true })

    if (ordersError) throw ordersError
    if (!orders || orders.length === 0) {
      return { data: null, error: 'No analytics data found for this period' }
    }

    // Group orders by day
    const dayMap = new Map<string, { revenue: number; orders: number; customers: Set<string> }>()

    orders.forEach(order => {
      if (!order.created_at) return
      const date = new Date(order.created_at)
      const dayKey = date.toISOString().split('T')[0] // YYYY-MM-DD

      if (!dayMap.has(dayKey)) {
        dayMap.set(dayKey, {
          revenue: 0,
          orders: 0,
          customers: new Set()
        })
      }

      const day = dayMap.get(dayKey)!
      day.revenue += order.total
      day.orders += 1
      if (order.user_id) {
        day.customers.add(order.user_id)
      }
    })

    // Convert to array and format
    const analyticsData = Array.from(dayMap.entries()).map(([date, data]) => {
      return {
        date: new Date(date).toLocaleDateString(locale === 'ar' ? 'ar-DZ' : 'fr-FR'),
        revenue: formatCurrency(data.revenue),
        orders: data.orders,
        customers: data.customers.size,
        average_order_value: formatCurrency(Math.round(data.revenue / data.orders))
      }
    })

    // Define headers based on locale
    const headers = locale === 'ar' ? {
      date: 'التاريخ',
      revenue: 'الإيرادات',
      orders: 'عدد الطلبات',
      customers: 'عدد العملاء',
      average_order_value: 'متوسط قيمة الطلب'
    } : {
      date: 'Date',
      revenue: 'Chiffre d\'Affaires',
      orders: 'Nombre de Commandes',
      customers: 'Nombre de Clients',
      average_order_value: 'Valeur Moyenne Commande'
    }

    const csv = generateCSV(analyticsData, headers)
    return { data: csv, error: null }
  } catch (error) {
    console.error('Error exporting analytics:', error)
    return { data: null, error: 'Failed to export analytics' }
  }
}
