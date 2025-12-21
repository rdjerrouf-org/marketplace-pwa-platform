#!/usr/bin/env node

/**
 * Seed Test Cart Items
 * 
 * This script adds cart items to the database for the test user (testuser@test.com)
 * This is needed because the UI cart (Zustand) doesn't sync with the database yet.
 * 
 * Usage:
 *   node scripts/seed-test-cart.js
 * 
 * Or via Docker:
 *   docker exec supabase_db_grocery-pwa-platform psql -U postgres -d postgres -f /path/to/seed-cart.sql
 */

const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://127.0.0.1:54321'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU'

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function seedTestCart() {
  console.log('🛒 Seeding test cart items...\n')

  try {
    // Get test user
    const { data: users, error: userError } = await supabase
      .from('auth.users')
      .select('id')
      .eq('email', 'testuser@test.com')
      .single()

    if (userError || !users) {
      // Try auth schema
      const { data: { users: authUsers }, error: authError } = await supabase.auth.admin.listUsers()
      const testUser = authUsers?.find(u => u.email === 'testuser@test.com')
      
      if (!testUser) {
        console.error('❌ Test user (testuser@test.com) not found')
        console.log('💡 Create the user first or update the email in this script')
        process.exit(1)
      }
      
      var userId = testUser.id
    } else {
      var userId = users.id
    }

    console.log('✅ Found test user:', userId)

    // Get ahmed-grocery tenant
    const { data: tenant, error: tenantError } = await supabase
      .from('tenants')
      .select('id')
      .eq('slug', 'ahmed-grocery')
      .single()

    if (tenantError || !tenant) {
      console.error('❌ ahmed-grocery tenant not found')
      process.exit(1)
    }

    console.log('✅ Found tenant:', tenant.id)

    // Get some products
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('id, name, price')
      .eq('tenant_id', tenant.id)
      .eq('is_active', true)
      .limit(3)

    if (productsError || !products || products.length === 0) {
      console.error('❌ No products found for ahmed-grocery')
      process.exit(1)
    }

    console.log(`✅ Found ${products.length} products\n`)

    // Clear existing cart items for this user
    const { error: deleteError } = await supabase
      .from('cart_items')
      .delete()
      .eq('user_id', userId)
      .eq('tenant_id', tenant.id)

    if (deleteError) {
      console.warn('⚠️  Warning clearing old cart items:', deleteError.message)
    } else {
      console.log('🗑️  Cleared existing cart items')
    }

    // Insert cart items
    const cartItems = products.slice(0, 2).map((product, index) => ({
      user_id: userId,
      tenant_id: tenant.id,
      product_id: product.id,
      quantity: index === 0 ? 2 : 1
    }))

    const { data: inserted, error: insertError } = await supabase
      .from('cart_items')
      .insert(cartItems)
      .select()

    if (insertError) {
      console.error('❌ Error inserting cart items:', insertError.message)
      process.exit(1)
    }

    console.log('\n✅ Cart items added successfully!\n')
    console.log('Cart Contents:')
    console.log('─'.repeat(60))
    
    let total = 0
    products.slice(0, 2).forEach((product, index) => {
      const qty = index === 0 ? 2 : 1
      const subtotal = product.price * qty
      total += subtotal
      console.log(`  ${qty}x ${product.name.padEnd(30)} ${product.price.toFixed(2)} DZD`)
      console.log(`     ${' '.repeat(30)} = ${subtotal.toFixed(2)} DZD`)
    })
    
    console.log('─'.repeat(60))
    console.log(`  Subtotal: ${total.toFixed(2)} DZD`)
    console.log('─'.repeat(60))
    
    console.log('\n🎉 Test cart ready! You can now run the checkout test.\n')

  } catch (error) {
    console.error('❌ Unexpected error:', error)
    process.exit(1)
  }
}

seedTestCart()
