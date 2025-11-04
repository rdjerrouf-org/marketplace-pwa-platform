-- Manual insertion of new categories (run after seed.sql)
-- This will add all the new categories to the existing Ahmed Grocery store

INSERT INTO categories (tenant_id, name, name_ar, name_fr, slug, display_order, is_active)
SELECT 
    t.id,
    cat.name,
    cat.name_ar,
    cat.name_fr,
    cat.slug,
    cat.display_order,
    true
FROM tenants t
CROSS JOIN (
    VALUES
        ('Bakery & Bread', 'خبز ومعجنات', 'Boulangerie et pain', 'bakery-bread', 5),
        ('Canned & Packaged', 'معلبات ومعبأة', 'Conserves et emballés', 'canned-packaged', 6),
        ('Pasta, Rice & Grains', 'معكرونة وأرز وحبوب', 'Pâtes, riz et céréales', 'pasta-rice-grains', 7),
        ('Spices & Condiments', 'توابل وبهارات', 'Épices et condiments', 'spices-condiments', 8),
        ('Snacks & Sweets', 'وجبات خفيفة وحلويات', 'Collations et sucreries', 'snacks-sweets', 9),
        ('Frozen Foods', 'أطعمة مجمدة', 'Produits surgelés', 'frozen-foods', 10),
        ('Household & Cleaning', 'منتجات تنظيف ومنزلية', 'Entretien et nettoyage', 'household-cleaning', 11),
        ('Personal Care', 'عناية شخصية', 'Hygiène personnelle', 'personal-care', 12),
        ('Oils & Fats', 'زيوت ودهون', 'Huiles et matières grasses', 'oils-fats', 13),
        ('Breakfast & Spreads', 'فطور ومعجونات', 'Petit déjeuner et tartinades', 'breakfast-spreads', 14),
        ('Baby Products', 'منتجات أطفال', 'Produits bébé', 'baby-products', 15),
        ('Pet Supplies', 'مستلزمات حيوانات أليفة', 'Produits pour animaux', 'pet-supplies', 16)
) AS cat(name, name_ar, name_fr, slug, display_order)
WHERE t.slug = 'ahmed-grocery'
ON CONFLICT (tenant_id, slug) DO NOTHING;
