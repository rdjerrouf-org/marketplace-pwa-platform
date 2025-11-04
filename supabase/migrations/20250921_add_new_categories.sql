-- Add new grocery categories with French and Arabic translations
-- Migration: Add comprehensive category list for Algerian grocery stores

DO $$
DECLARE
    tenant_uuid UUID;
BEGIN
    -- Get the Ahmed Grocery tenant ID
    SELECT id INTO tenant_uuid FROM tenants WHERE slug = 'ahmed-grocery' LIMIT 1;
    
    -- Only proceed if tenant exists
    IF tenant_uuid IS NOT NULL THEN
        -- Insert new categories
        INSERT INTO categories (tenant_id, name, name_ar, name_fr, slug, display_order) VALUES
        -- Bakery & Bread
        (tenant_uuid, 'Bakery & Bread', 'خبز ومعجنات', 'Boulangerie et pain', 'bakery-bread', 5),
        
        -- Canned & Packaged Foods
        (tenant_uuid, 'Canned & Packaged', 'معلبات ومعبأة', 'Conserves et emballés', 'canned-packaged', 6),
        
        -- Pasta, Rice & Grains
        (tenant_uuid, 'Pasta, Rice & Grains', 'معكرونة وأرز وحبوب', 'Pâtes, riz et céréales', 'pasta-rice-grains', 7),
        
        -- Spices & Condiments
        (tenant_uuid, 'Spices & Condiments', 'توابل وبهارات', 'Épices et condiments', 'spices-condiments', 8),
        
        -- Snacks & Sweets
        (tenant_uuid, 'Snacks & Sweets', 'وجبات خفيفة وحلويات', 'Collations et sucreries', 'snacks-sweets', 9),
        
        -- Frozen Foods
        (tenant_uuid, 'Frozen Foods', 'أطعمة مجمدة', 'Produits surgelés', 'frozen-foods', 10),
        
        -- Household & Cleaning
        (tenant_uuid, 'Household & Cleaning', 'منتجات تنظيف ومنزلية', 'Entretien et nettoyage', 'household-cleaning', 11),
        
        -- Personal Care
        (tenant_uuid, 'Personal Care', 'عناية شخصية', 'Hygiène personnelle', 'personal-care', 12),
        
        -- Oils & Fats
        (tenant_uuid, 'Oils & Fats', 'زيوت ودهون', 'Huiles et matières grasses', 'oils-fats', 13),
        
        -- Breakfast & Spreads
        (tenant_uuid, 'Breakfast & Spreads', 'فطور ومعجونات', 'Petit déjeuner et tartinades', 'breakfast-spreads', 14),
        
        -- Baby Products
        (tenant_uuid, 'Baby Products', 'منتجات أطفال', 'Produits bébé', 'baby-products', 15),
        
        -- Pet Supplies
        (tenant_uuid, 'Pet Supplies', 'مستلزمات حيوانات أليفة', 'Produits pour animaux', 'pet-supplies', 16)
        
        ON CONFLICT (tenant_id, slug) DO NOTHING;
        
        RAISE NOTICE 'Successfully added new categories for tenant: %', tenant_uuid;
    ELSE
        RAISE NOTICE 'Tenant not found. Skipping category insertion.';
    END IF;
END $$;
