export type { Database } from './database.types'
import type { Database } from './database.types'

// DB row aliases — always in sync with migrations
export type Tenant = Database['public']['Tables']['tenants']['Row']
export type Category = Database['public']['Tables']['categories']['Row']

// Typed shape for the JSONB permissions column on store_admins
export interface StoreAdminPermissions {
  products?: boolean
  orders?: boolean
  customers?: boolean
  settings?: boolean
  analytics?: boolean
  delivery?: boolean
  staff?: boolean
  promotions?: boolean
  inventory?: boolean
  reports?: boolean
}

export interface Product {
  id: string
  tenant_id: string
  category_id?: string
  sku?: string
  barcode?: string
  name: string
  name_ar?: string
  name_fr?: string
  description?: string
  description_ar?: string
  description_fr?: string
  image_url?: string
  price: number
  sale_price?: number
  stock_quantity: number
  low_stock_threshold: number
  unit: string
  weight?: number
  expiry_date?: string
  is_featured: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Order {
  id: string
  tenant_id: string
  order_number: string
  status: string
  payment_status: string
  customer_name: string
  customer_phone: string
  customer_email?: string
  delivery_address?: string
  delivery_fee: number
  subtotal: number
  total: number
  notes?: string
  created_at: string
  updated_at: string
}

export interface OrderItem {
  id: string
  order_id: string
  product_id?: string
  quantity: number
  unit_price: number
  total_price: number
  product_name: string
  created_at: string
}
