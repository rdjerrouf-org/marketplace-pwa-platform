'use server'

import { createServerActionClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'

const checkoutSchema = z.object({
  tenant_id: z.string().uuid(),
  tenant_slug: z.string(),
  customer_name: z.string().min(1, 'Name is required'),
  customer_phone: z.string().min(8, 'Valid phone number is required'),
  // Email is optional; treat a blank string as "not provided" so an empty
  // field doesn't fail email validation.
  customer_email: z.preprocess(
    (v) => (v === '' ? undefined : v),
    z.string().email().optional()
  ),
  delivery_address: z.string().min(10, 'Delivery address is required'),
  wilaya: z.string().min(1, 'Wilaya is required'),
  commune: z.string().min(1, 'Commune is required'),
  notes: z.string().optional(),
  payment_method: z.enum(['cash', 'card']).default('cash'),
})

const orderStatusSchema = z.object({
  order_id: z.string().uuid(),
  status: z.enum(['pending', 'confirmed', 'processing', 'out_for_delivery', 'delivered', 'cancelled']),
  tenant_slug: z.string().optional(),  // For revalidating store admin pages
})

export async function createOrder(input: z.infer<typeof checkoutSchema>) {
  console.log('📦 Server: createOrder action called')
  try {
    console.log('📦 Server: Validating input data...')
    const validated = checkoutSchema.parse(input)
    console.log('📦 Server: Validation passed')
    console.log('📦 Server: Tenant ID:', validated.tenant_id)
    console.log('📦 Server: Tenant slug:', validated.tenant_slug)
    console.log('📦 Server: Customer:', validated.customer_name)
    console.log('📦 Server: Payment method:', validated.payment_method)

    const supabase = await createServerActionClient()
    console.log('📦 Server: Supabase client created')

    const { data: { user } } = await supabase.auth.getUser()
    console.log('📦 Server: User check:', { hasUser: !!user, userId: user?.id })

    if (!user) {
      console.error('🔴 Server: No authenticated user')
      return { success: false, error: 'Authentication required' }
    }

    // Get user's cart items for this tenant
    console.log('📦 Server: Fetching cart items...')
    const { data: cartItems, error: cartError } = await supabase
      .from('cart_items')
      .select(`
        id,
        quantity,
        product_id,
        variant_id,
        products (
          id,
          name,
          name_ar,
          name_fr,
          price,
          stock_quantity,
          is_active
        ),
        product_variants (
          id,
          variant_name,
          price,
          stock_quantity,
          is_active
        )
      `)
      .eq('user_id', user.id)
      .eq('tenant_id', validated.tenant_id)

    console.log('📦 Server: Cart query result:', {
      itemsCount: cartItems?.length || 0,
      hasError: !!cartError,
      error: cartError?.message
    })

    if (cartError || !cartItems || cartItems.length === 0) {
      console.error('🔴 Server: Cart is empty or error occurred:', cartError?.message)
      return { success: false, error: 'Cart is empty or could not be retrieved' }
    }

    console.log('📦 Server: Cart items found:', cartItems.length)

    // Validate cart items and calculate totals
    console.log('📦 Server: Validating cart items and calculating totals...')
    let subtotal = 0
    const orderItems = []

    for (const item of cartItems) {
      const product = item.products as any
      // The selected variant (size/color), if this cart line has one
      const variant = (item as any).product_variants as any

      // When a variant is chosen, its price/stock override the product's
      const effectivePrice = variant?.price ?? product?.price
      const availableStock = variant ? variant.stock_quantity : product?.stock_quantity

      console.log('📦 Server: Processing item:', {
        productId: product?.id,
        productName: product?.name,
        variant: variant?.variant_name,
        quantity: item.quantity,
        price: effectivePrice,
        inStock: availableStock,
        isActive: product?.is_active
      })

      if (!product || !product.is_active) {
        console.error('🔴 Server: Product is inactive or not found:', product?.name)
        return { success: false, error: `Product ${product?.name || 'unknown'} is no longer available` }
      }

      if (availableStock < item.quantity) {
        console.error('🔴 Server: Insufficient stock:', {
          product: product.name,
          variant: variant?.variant_name,
          requested: item.quantity,
          available: availableStock
        })
        return { success: false, error: `Insufficient stock for ${product.name}${variant ? ` (${variant.variant_name})` : ''}. Available: ${availableStock}` }
      }

      const itemTotal = effectivePrice * item.quantity
      subtotal += itemTotal

      orderItems.push({
        product_id: product.id,
        variant_id: variant?.id ?? null,
        variant_name: variant?.variant_name ?? null,
        quantity: item.quantity,
        unit_price: effectivePrice,
        total_price: itemTotal,
        product_name: product.name,
      })
    }

    console.log('📦 Server: Items validated. Subtotal:', subtotal, 'DZD')

    // Get tenant delivery fee
    console.log('📦 Server: Fetching tenant details...')
    const { data: tenant } = await supabase
      .from('tenants')
      .select('delivery_fee, minimum_order')
      .eq('id', validated.tenant_id)
      .single()

    if (!tenant) {
      console.error('🔴 Server: Tenant not found')
      return { success: false, error: 'Store not found' }
    }

    console.log('📦 Server: Tenant settings:', {
      deliveryFee: tenant.delivery_fee,
      minimumOrder: tenant.minimum_order
    })

    // Use nullish coalescing so that a null minimum_order means no minimum
    const minimumOrder = tenant.minimum_order ?? 0
    if (subtotal < minimumOrder) {
      console.error('🔴 Server: Order below minimum:', {
        subtotal,
        minimum: minimumOrder
      })
      return { success: false, error: `Minimum order amount is ${minimumOrder} DZD` }
    }

    const deliveryFee = tenant.delivery_fee || 0
    const total = subtotal + deliveryFee

    console.log('📦 Server: Order totals:', {
      subtotal,
      deliveryFee,
      total
    })

    // Generate order number (max 20 chars for DB)
    // Format: ORD-XXXXX-YYYY (4 + 5 + 1 + 4 = 14 chars, leaving room for growth)
    const timestamp = Date.now().toString().slice(-8) // Last 8 digits
    const random = Math.random().toString(36).substr(2, 4).toUpperCase()
    const orderNumber = `ORD-${timestamp}-${random}`
    console.log('📦 Server: Generated order number:', orderNumber)

    // Create order in a transaction
    console.log('📦 Server: Creating order record...')
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        tenant_id: validated.tenant_id,
        user_id: user.id,
        order_number: orderNumber,
        status: 'pending',
        payment_status: validated.payment_method === 'cash' ? 'pending' : 'pending',
        customer_name: validated.customer_name,
        customer_phone: validated.customer_phone,
        customer_email: validated.customer_email,
        delivery_address: `${validated.delivery_address}, ${validated.commune}, ${validated.wilaya}`,
        delivery_fee: deliveryFee,
        subtotal: subtotal,
        total: total,
        notes: validated.notes,
      })
      .select()
      .single()

    console.log('📦 Server: Order creation result:', {
      success: !!order,
      orderId: order?.id,
      hasError: !!orderError,
      error: orderError?.message
    })

    if (orderError) {
      console.error('🔴 Server: Failed to create order:', orderError.message)
      return { success: false, error: 'Failed to create order' }
    }

    console.log('📦 Server: Order created successfully. ID:', order.id)

    // Add order items
    console.log('📦 Server: Adding order items...')
    console.log('📦 Server: Number of items to add:', orderItems.length)

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(
        orderItems.map(item => ({
          ...item,
          order_id: order.id,
        }))
      )

    if (itemsError) {
      console.error('🔴 Server: Failed to add order items:', itemsError.message)
      console.log('📦 Server: Rolling back order creation...')
      // Rollback order creation
      await supabase.from('orders').delete().eq('id', order.id)
      return { success: false, error: 'Failed to add order items' }
    }

    console.log('📦 Server: Order items added successfully')

    // Update stock — decrement the variant's stock when a variant was ordered,
    // otherwise the product's own stock.
    //
    // NOTE: this runs with the service-role client on purpose. The order is placed
    // by a customer, but products/product_variants writes are restricted by RLS to
    // store admins — so a user-scoped client would silently update 0 rows and stock
    // would never decrement. The decrement only touches rows for items in the
    // already-validated cart, so bypassing RLS here is safe.
    console.log('📦 Server: Updating stock...')
    const admin = createAdminClient()
    for (const item of cartItems) {
      const product = item.products as any
      const variant = (item as any).product_variants as any

      if (variant) {
        const newStock = variant.stock_quantity - item.quantity
        console.log(`📦 Server: Updating ${product.name} (${variant.variant_name}): ${variant.stock_quantity} → ${newStock}`)
        await admin
          .from('product_variants')
          .update({ stock_quantity: newStock })
          .eq('id', variant.id)
      } else {
        const newStock = product.stock_quantity - item.quantity
        console.log(`📦 Server: Updating ${product.name}: ${product.stock_quantity} → ${newStock}`)
        await admin
          .from('products')
          .update({ stock_quantity: newStock })
          .eq('id', product.id)
      }
    }

    console.log('📦 Server: Stock updated successfully')

    // Clear user's cart for this tenant
    console.log('📦 Server: Clearing cart...')
    await supabase
      .from('cart_items')
      .delete()
      .eq('user_id', user.id)
      .eq('tenant_id', validated.tenant_id)

    console.log('📦 Server: Cart cleared')
    console.log('📦 Server: Revalidating paths...')
    revalidatePath(`/stores/${validated.tenant_slug}`)
    revalidatePath(`/stores/${validated.tenant_slug}/orders`)

    console.log('🟢 Server: Order created successfully!')
    console.log('🟢 Server: Order details:', {
      id: order.id,
      orderNumber: order.order_number,
      total: total
    })

    return {
      success: true,
      order: {
        id: order.id,
        order_number: order.order_number,
        total: total
      }
    }

  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('🔴 Server: Validation error:', error.issues)
      return {
        success: false,
        error: 'Validation failed',
        errors: error.issues
      }
    }

    console.error('🔴 Server: Order creation error:', error)
    console.error('🔴 Server: Error details:', JSON.stringify(error, null, 2))
    return { success: false, error: 'An unexpected error occurred' }
  }
}

export async function updateOrderStatus(input: z.infer<typeof orderStatusSchema>) {
  try {
    const validated = orderStatusSchema.parse(input)
    const supabase = await createServerActionClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { success: false, error: 'Authentication required' }
    }

    // Get order details
    const { data: order } = await supabase
      .from('orders')
      .select('user_id, tenant_id')
      .eq('id', validated.order_id)
      .single()

    if (!order) {
      return { success: false, error: 'Order not found' }
    }

    // Check if user is a store admin for this order's tenant
    const { data: storeAdmin } = await supabase
      .from('store_admins')
      .select('permissions')
      .eq('user_id', user.id)
      .eq('tenant_id', order.tenant_id ?? '')
      .eq('is_active', true)
      .single()

    const isStoreAdmin = storeAdmin && (storeAdmin.permissions as Record<string, unknown>)?.orders === true
    const isOrderOwner = order.user_id === user.id

    // Authorization logic:
    // - Store admins with orders permission can update any order status
    // - Regular users can only cancel their own pending orders
    if (!isStoreAdmin) {
      if (!isOrderOwner) {
        return { success: false, error: 'Not authorized to update this order' }
      }
      if (validated.status !== 'cancelled') {
        return { success: false, error: 'Users can only cancel their own orders' }
      }
    }

    // Update order status
    const { error } = await supabase
      .from('orders')
      .update({
        status: validated.status,
        updated_at: new Date().toISOString()
      })
      .eq('id', validated.order_id)

    if (error) {
      return { success: false, error: 'Failed to update order status' }
    }

    // Revalidate relevant pages
    revalidatePath('/admin/orders')
    revalidatePath('/orders')
    if (validated.tenant_slug) {
      revalidatePath(`/stores/${validated.tenant_slug}/admin/orders`)
    }

    return { success: true }

  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: 'Validation failed',
        errors: error.issues
      }
    }

    return { success: false, error: 'An unexpected error occurred' }
  }
}

export async function cancelOrder(orderId: string) {
  return updateOrderStatus({ order_id: orderId, status: 'cancelled' })
}

export async function getOrder(orderId: string) {
  const supabase = await createServerActionClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: 'Authentication required' }
  }

  const { data: order, error } = await supabase
    .from('orders')
    .select(`
      *,
      order_items (
        id,
        quantity,
        unit_price,
        total_price,
        product_name,
        products (
          id,
          name,
          name_ar,
          name_fr,
          image_url
        )
      ),
      tenants (
        name,
        name_ar,
        name_fr,
        slug
      )
    `)
    .eq('id', orderId)
    .eq('user_id', user.id)
    .single()

  if (error) {
    return { success: false, error: 'Order not found' }
  }

  return { success: true, order }
}

export async function getUserOrders(tenantSlug?: string) {
  const supabase = await createServerActionClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: 'Authentication required' }
  }

  let query = supabase
    .from('orders')
    .select(`
      id,
      order_number,
      status,
      payment_status,
      total,
      created_at,
      tenants (
        name,
        name_ar,
        name_fr,
        slug
      )
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (tenantSlug) {
    // Filter by tenant slug
    query = query.eq('tenants.slug', tenantSlug)
  }

  const { data: orders, error } = await query

  if (error) {
    return { success: false, error: 'Failed to retrieve orders' }
  }

  return { success: true, orders }
}