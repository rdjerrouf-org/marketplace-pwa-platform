import { createServerClient } from './server'
import { Database } from './types'

type DbTenant = Database['public']['Tables']['tenants']['Row']
type DbCategory = Database['public']['Tables']['categories']['Row']
type DbProduct = Database['public']['Tables']['products']['Row']

export interface StoreData {
  tenant: DbTenant
  categories: DbCategory[]
  featuredProducts: DbProduct[]
}

export async function getStoreData(slug: string): Promise<StoreData | null> {
  const supabase = await createServerClient()

  // Get tenant by slug
  const { data: tenant, error: tenantError } = await supabase
    .from('tenants')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .single()

  if (tenantError || !tenant) {
    return null
  }

  // Get categories for this tenant
  const { data: categories, error: categoriesError } = await supabase
    .from('categories')
    .select('*')
    .eq('tenant_id', tenant.id)
    .eq('is_active', true)
    .order('display_order')

  if (categoriesError) {
    console.error('Error fetching categories:', categoriesError)
  }

  // Get featured products for this tenant
  const { data: featuredProducts, error: productsError } = await supabase
    .from('products')
    .select('*')
    .eq('tenant_id', tenant.id)
    .eq('is_active', true)
    .eq('is_featured', true)
    .order('created_at', { ascending: false })

  if (productsError) {
    console.error('Error fetching products:', productsError)
  }

  return {
    tenant,
    categories: categories || [],
    featuredProducts: featuredProducts || []
  }
}

export async function getTenantBySlug(slug: string): Promise<DbTenant | null> {
  const supabase = await createServerClient()

  const { data: tenant, error } = await supabase
    .from('tenants')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .single()

  if (error || !tenant) {
    return null
  }

  return tenant
}

export async function getCategoriesByTenant(tenantId: string): Promise<DbCategory[]> {
  const supabase = await createServerClient()

  const { data: categories, error } = await supabase
    .from('categories')
    .select('*')
    .eq('tenant_id', tenantId)
    .eq('is_active', true)
    .order('display_order')

  if (error) {
    console.error('Error fetching categories:', error)
    return []
  }

  return categories || []
}

export async function getProductsByCategory(
  tenantId: string,
  categoryId: string
): Promise<DbProduct[]> {
  const supabase = await createServerClient()

  const { data: products, error } = await supabase
    .from('products')
    .select('*')
    .eq('tenant_id', tenantId)
    .eq('category_id', categoryId)
    .eq('is_active', true)
    .order('name')

  if (error) {
    console.error('Error fetching products:', error)
    return []
  }

  return products || []
}

export async function searchProducts(
  tenantId: string,
  query: string
): Promise<DbProduct[]> {
  const supabase = await createServerClient()

  const { data: products, error } = await supabase
    .from('products')
    .select('*')
    .eq('tenant_id', tenantId)
    .eq('is_active', true)
    .or(`name.ilike.%${query}%,name_fr.ilike.%${query}%,name_ar.ilike.%${query}%,description.ilike.%${query}%`)
    .order('name')
    .limit(20)

  if (error) {
    console.error('Error searching products:', error)
    return []
  }

  return products || []
}

export async function getProductById(productId: string): Promise<DbProduct | null> {
  const supabase = await createServerClient()

  const { data: product, error } = await supabase
    .from('products')
    .select('*')
    .eq('id', productId)
    .eq('is_active', true)
    .single()

  if (error || !product) {
    return null
  }

  return product
}

type DbVariant = Database['public']['Tables']['product_variants']['Row']

/** Fetch the active variants (sizes/colors) for a single product. */
export async function getProductVariants(productId: string): Promise<DbVariant[]> {
  const supabase = await createServerClient()

  const { data, error } = await supabase
    .from('product_variants')
    .select('*')
    .eq('product_id', productId)
    .eq('is_active', true)
    .order('is_default', { ascending: false })

  if (error || !data) {
    return []
  }

  return data
}

/**
 * Return the set of product ids (within a tenant) that have at least one active
 * variant. Used by product listings to decide whether a card should quick-add
 * or send the shopper to the product page to choose options.
 */
export async function getProductIdsWithVariants(tenantId: string): Promise<Set<string>> {
  const supabase = await createServerClient()

  const { data, error } = await supabase
    .from('product_variants')
    .select('product_id')
    .eq('tenant_id', tenantId)
    .eq('is_active', true)

  if (error || !data) {
    return new Set()
  }

  return new Set(data.map(row => row.product_id).filter(Boolean) as string[])
}