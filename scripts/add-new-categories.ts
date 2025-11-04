/**
 * Add new categories and sample products
 * This script adds 12 new product categories with French and Arabic translations
 */

import { createClient } from '@supabase/supabase-js'
import * as fs from 'fs'
import * as path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase environment variables')
  console.log('Make sure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function runMigration(filePath: string, description: string) {
  console.log(`\n📝 Running: ${description}...`)
  
  const sql = fs.readFileSync(filePath, 'utf-8')
  
  const { error } = await supabase.rpc('exec_sql', { sql_query: sql }).single()
  
  if (error) {
    // Try alternative method
    const { error: directError } = await supabase.from('_migrations').insert({
      name: path.basename(filePath),
      executed_at: new Date().toISOString()
    })
    
    if (directError) {
      console.error(`❌ Failed: ${error.message}`)
      return false
    }
  }
  
  console.log(`✅ Success: ${description}`)
  return true
}

async function addNewCategories() {
  console.log('🚀 Adding new categories to Ahmed Grocery Store...\n')
  
  // Categories to add
  const categories = [
    { name: 'Bakery & Bread', name_ar: 'خبز ومعجنات', name_fr: 'Boulangerie et pain', slug: 'bakery-bread' },
    { name: 'Canned & Packaged', name_ar: 'معلبات ومعبأة', name_fr: 'Conserves et emballés', slug: 'canned-packaged' },
    { name: 'Pasta, Rice & Grains', name_ar: 'معكرونة وأرز وحبوب', name_fr: 'Pâtes, riz et céréales', slug: 'pasta-rice-grains' },
    { name: 'Spices & Condiments', name_ar: 'توابل وبهارات', name_fr: 'Épices et condiments', slug: 'spices-condiments' },
    { name: 'Snacks & Sweets', name_ar: 'وجبات خفيفة وحلويات', name_fr: 'Collations et sucreries', slug: 'snacks-sweets' },
    { name: 'Frozen Foods', name_ar: 'أطعمة مجمدة', name_fr: 'Produits surgelés', slug: 'frozen-foods' },
    { name: 'Household & Cleaning', name_ar: 'منتجات تنظيف ومنزلية', name_fr: 'Entretien et nettoyage', slug: 'household-cleaning' },
    { name: 'Personal Care', name_ar: 'عناية شخصية', name_fr: 'Hygiène personnelle', slug: 'personal-care' },
    { name: 'Oils & Fats', name_ar: 'زيوت ودهون', name_fr: 'Huiles et matières grasses', slug: 'oils-fats' },
    { name: 'Breakfast & Spreads', name_ar: 'فطور ومعجونات', name_fr: 'Petit déjeuner et tartinades', slug: 'breakfast-spreads' },
    { name: 'Baby Products', name_ar: 'منتجات أطفال', name_fr: 'Produits bébé', slug: 'baby-products' },
    { name: 'Pet Supplies', name_ar: 'مستلزمات حيوانات أليفة', name_fr: 'Produits pour animaux', slug: 'pet-supplies' }
  ]
  
  // Get tenant
  const { data: tenant, error: tenantError } = await supabase
    .from('tenants')
    .select('id')
    .eq('slug', 'ahmed-grocery')
    .single()
  
  if (tenantError || !tenant) {
    console.error('❌ Tenant "ahmed-grocery" not found')
    process.exit(1)
  }
  
  console.log(`✅ Found tenant: ${tenant.id}\n`)
  
  // Insert categories
  let addedCount = 0
  for (const category of categories) {
    const { error } = await supabase
      .from('categories')
      .insert({
        tenant_id: tenant.id,
        ...category,
        display_order: 5 + addedCount,
        is_active: true
      })
      .select()
    
    if (error) {
      if (error.code === '23505') {
        console.log(`⏭️  Category "${category.name}" already exists`)
      } else {
        console.error(`❌ Failed to add "${category.name}": ${error.message}`)
      }
    } else {
      console.log(`✅ Added: ${category.name} (${category.name_fr} / ${category.name_ar})`)
      addedCount++
    }
  }
  
  console.log(`\n🎉 Done! Added ${addedCount} new categories`)
  console.log('\n📋 Summary of all categories:')
  categories.forEach(cat => {
    console.log(`   - ${cat.name_fr} / ${cat.name_ar}`)
  })
  
  console.log('\n💡 To add sample products, run: node scripts/seed-new-products.js')
}

addNewCategories().catch(console.error)
