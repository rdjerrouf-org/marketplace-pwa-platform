/**
 * Add new categories with French and Arabic translations
 * Run: node scripts/add-new-categories.js
 */

import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'
import { fileURLToPath } from 'url'
import { dirname, resolve } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// Load environment variables
config({ path: resolve(__dirname, '../.env.local') })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase environment variables')
  console.log('Make sure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

const newCategories = [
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

async function addCategories() {
  console.log('🚀 Adding new categories to Ahmed Grocery Store...\n')
  
  // Get tenant
  const { data: tenant, error: tenantError } = await supabase
    .from('tenants')
    .select('id')
    .eq('slug', 'ahmed-grocery')
    .single()
  
  if (tenantError || !tenant) {
    console.error('❌ Tenant "ahmed-grocery" not found:', tenantError)
    process.exit(1)
  }
  
  console.log(`✅ Found tenant: ${tenant.id}\n`)
  
  // Insert categories
  let addedCount = 0
  let skippedCount = 0
  
  for (let i = 0; i < newCategories.length; i++) {
    const category = newCategories[i]
    const { data, error } = await supabase
      .from('categories')
      .insert({
        tenant_id: tenant.id,
        name: category.name,
        name_ar: category.name_ar,
        name_fr: category.name_fr,
        slug: category.slug,
        display_order: 5 + i,
        is_active: true
      })
      .select()
    
    if (error) {
      if (error.code === '23505') {
        console.log(`⏭️  "${category.name_fr}" already exists`)
        skippedCount++
      } else {
        console.error(`❌ Failed to add "${category.name}": ${error.message}`)
      }
    } else {
      console.log(`✅ Added: ${category.name_fr} / ${category.name_ar}`)
      addedCount++
    }
  }
  
  console.log(`\n🎉 Done! Added ${addedCount} new categories, skipped ${skippedCount} existing`)
  console.log('\n📋 All new categories:')
  newCategories.forEach(cat => {
    console.log(`   🏷️  ${cat.name_fr} / ${cat.name_ar}`)
  })
  
  console.log('\n✨ Your store now has comprehensive category coverage!')
  console.log('🔄 Refresh your browser to see the new categories')
}

addCategories().catch(console.error)
