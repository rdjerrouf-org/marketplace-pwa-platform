import { notFound } from 'next/navigation'
import { StoreLayout } from '@/components/layout/StoreLayout'
import { ProductDetailView } from '@/components/shop/ProductDetailView'
import { getTenantBySlug, getCategoriesByTenant, getProductById, getProductsByCategory, getProductVariants, getProductIdsWithVariants } from '@/lib/supabase/queries'
import { dbProductsToFrontend, dbVariantsToFrontend } from '@/lib/utils/product'

interface ProductDetailPageProps {
  params: {
    slug: string
    productId: string
  }
  searchParams: {
    locale?: 'fr' | 'ar'
  }
}

export default async function ProductDetailPage({ params, searchParams }: ProductDetailPageProps) {
  const { slug, productId } = await params
  const resolvedSearchParams = await searchParams
  const locale = resolvedSearchParams.locale || 'fr'

  // Get tenant data
  const tenant = await getTenantBySlug(slug)
  if (!tenant) {
    notFound()
  }

  // Get categories for navigation
  const categories = await getCategoriesByTenant(tenant.id)

  // Get product details
  const dbProduct = await getProductById(productId)
  if (!dbProduct || dbProduct.tenant_id !== tenant.id) {
    notFound()
  }

  const product = dbProductsToFrontend([dbProduct])[0]

  // Attach this product's variants (sizes/colors) for the purchase selector
  const dbVariants = await getProductVariants(productId)
  product.variants = dbVariantsToFrontend(dbVariants)
  product.hasVariants = product.variants.length > 0

  // Set of product ids in this store that have variants — used to mark related cards
  const variantProductIds = await getProductIdsWithVariants(tenant.id)

  // Get related products from the same category
  let relatedProducts: ReturnType<typeof dbProductsToFrontend> = []
  if (dbProduct.category_id) {
    const dbRelatedProducts = await getProductsByCategory(tenant.id, dbProduct.category_id)
    // Filter out current product and limit to 4
    const filteredProducts = dbRelatedProducts.filter(p => p.id !== productId).slice(0, 4)
    relatedProducts = dbProductsToFrontend(filteredProducts)
    // Mark which related products have variants (so their cards say "Choose options")
    relatedProducts.forEach(p => { p.hasVariants = variantProductIds.has(p.id) })
  }

  return (
    <StoreLayout tenant={tenant} categories={categories} locale={locale}>
      <ProductDetailView
        product={product}
        relatedProducts={relatedProducts}
        tenant={tenant}
        locale={locale}
      />
    </StoreLayout>
  )
}