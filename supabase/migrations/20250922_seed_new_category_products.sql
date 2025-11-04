-- Seed products for new categories
-- Add sample products with images for the newly created categories

DO $$
DECLARE
    tenant_uuid UUID;
    cat_bakery UUID;
    cat_canned UUID;
    cat_pasta UUID;
    cat_spices UUID;
    cat_snacks UUID;
    cat_frozen UUID;
    cat_household UUID;
    cat_personal UUID;
    cat_oils UUID;
    cat_breakfast UUID;
    cat_baby UUID;
    cat_pet UUID;
BEGIN
    -- Get tenant and category IDs
    SELECT id INTO tenant_uuid FROM tenants WHERE slug = 'ahmed-grocery' LIMIT 1;
    
    IF tenant_uuid IS NOT NULL THEN
        -- Get category IDs
        SELECT id INTO cat_bakery FROM categories WHERE slug = 'bakery-bread' AND tenant_id = tenant_uuid;
        SELECT id INTO cat_canned FROM categories WHERE slug = 'canned-packaged' AND tenant_id = tenant_uuid;
        SELECT id INTO cat_pasta FROM categories WHERE slug = 'pasta-rice-grains' AND tenant_id = tenant_uuid;
        SELECT id INTO cat_spices FROM categories WHERE slug = 'spices-condiments' AND tenant_id = tenant_uuid;
        SELECT id INTO cat_snacks FROM categories WHERE slug = 'snacks-sweets' AND tenant_id = tenant_uuid;
        SELECT id INTO cat_frozen FROM categories WHERE slug = 'frozen-foods' AND tenant_id = tenant_uuid;
        SELECT id INTO cat_oils FROM categories WHERE slug = 'oils-fats' AND tenant_id = tenant_uuid;
        SELECT id INTO cat_breakfast FROM categories WHERE slug = 'breakfast-spreads' AND tenant_id = tenant_uuid;
        
        -- Insert sample products
        
        -- Bakery & Bread
        IF cat_bakery IS NOT NULL THEN
            INSERT INTO products (tenant_id, category_id, name, name_ar, name_fr, price, stock_quantity, unit, weight, image_url, sale_price, is_featured) VALUES
            (tenant_uuid, cat_bakery, 'Baguette', 'باغيت', 'Baguette', 30.00, 80, 'piece', 0.25, 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&h=400&fit=crop', NULL, true),
            (tenant_uuid, cat_bakery, 'Croissants (6 pcs)', 'كرواسون (6 قطع)', 'Croissants (6 pcs)', 250.00, 30, 'pack', 0.3, 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400&h=400&fit=crop', 220.00, false),
            (tenant_uuid, cat_bakery, 'Whole Wheat Bread', 'خبز القمح الكامل', 'Pain complet', 80.00, 50, 'loaf', 0.5, 'https://images.unsplash.com/photo-1585478259715-876acc5be8eb?w=400&h=400&fit=crop', NULL, false);
        END IF;
        
        -- Canned & Packaged
        IF cat_canned IS NOT NULL THEN
            INSERT INTO products (tenant_id, category_id, name, name_ar, name_fr, price, stock_quantity, unit, weight, image_url, sale_price, is_featured) VALUES
            (tenant_uuid, cat_canned, 'Tuna Cans (3 pcs)', 'تونة معلبة (3 علب)', 'Boîtes de thon (3 pcs)', 280.00, 60, 'pack', 0.48, 'https://images.unsplash.com/photo-1622227772946-c6c47ecf8d9b?w=400&h=400&fit=crop', 250.00, true),
            (tenant_uuid, cat_canned, 'Tomato Paste', 'معجون الطماطم', 'Concentré de tomate', 120.00, 45, 'can', 0.2, 'https://images.unsplash.com/photo-1584308972272-9e4e7685e80f?w=400&h=400&fit=crop', NULL, false),
            (tenant_uuid, cat_canned, 'Chickpeas Can', 'حمص معلب', 'Pois chiches en conserve', 90.00, 55, 'can', 0.4, 'https://images.unsplash.com/photo-1628408891097-74c8a8db45e8?w=400&h=400&fit=crop', NULL, false);
        END IF;
        
        -- Pasta, Rice & Grains
        IF cat_pasta IS NOT NULL THEN
            INSERT INTO products (tenant_id, category_id, name, name_ar, name_fr, price, stock_quantity, unit, weight, image_url, sale_price, is_featured) VALUES
            (tenant_uuid, cat_pasta, 'Couscous 1kg', 'كسكس 1 كلغ', 'Couscous 1kg', 180.00, 70, 'pack', 1.0, 'https://images.unsplash.com/photo-1626200419199-391ae4be7a41?w=400&h=400&fit=crop', 160.00, true),
            (tenant_uuid, cat_pasta, 'Spaghetti 500g', 'سباغيتي 500غ', 'Spaghetti 500g', 150.00, 50, 'pack', 0.5, 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400&h=400&fit=crop', NULL, false),
            (tenant_uuid, cat_pasta, 'White Rice 1kg', 'أرز أبيض 1 كلغ', 'Riz blanc 1kg', 200.00, 80, 'pack', 1.0, 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=400&fit=crop', NULL, true),
            (tenant_uuid, cat_pasta, 'Semolina 1kg', 'سميد 1 كلغ', 'Semoule 1kg', 120.00, 60, 'pack', 1.0, 'https://images.unsplash.com/photo-1572963013639-7a2c29873d9d?w=400&h=400&fit=crop', NULL, false);
        END IF;
        
        -- Spices & Condiments
        IF cat_spices IS NOT NULL THEN
            INSERT INTO products (tenant_id, category_id, name, name_ar, name_fr, price, stock_quantity, unit, weight, image_url, sale_price, is_featured) VALUES
            (tenant_uuid, cat_spices, 'Harissa Tube', 'هريسة أنبوب', 'Harissa tube', 80.00, 40, 'tube', 0.15, 'https://images.unsplash.com/photo-1599909533730-f9b6d6f0fc8e?w=400&h=400&fit=crop', NULL, true),
            (tenant_uuid, cat_spices, 'Cumin Powder 100g', 'كمون مطحون 100غ', 'Cumin moulu 100g', 120.00, 35, 'pack', 0.1, 'https://images.unsplash.com/photo-1596040033229-a0b857b95b2e?w=400&h=400&fit=crop', NULL, false),
            (tenant_uuid, cat_spices, 'Ras El Hanout', 'راس الحانوت', 'Ras el hanout', 200.00, 25, 'jar', 0.1, 'https://images.unsplash.com/photo-1596040033229-a0b857b95b2e?w=400&h=400&fit=crop', 180.00, false),
            (tenant_uuid, cat_spices, 'Sea Salt 500g', 'ملح البحر 500غ', 'Sel de mer 500g', 60.00, 70, 'pack', 0.5, 'https://images.unsplash.com/photo-1607512608930-4e3d0178a18b?w=400&h=400&fit=crop', NULL, false);
        END IF;
        
        -- Snacks & Sweets
        IF cat_snacks IS NOT NULL THEN
            INSERT INTO products (tenant_id, category_id, name, name_ar, name_fr, price, stock_quantity, unit, weight, image_url, sale_price, is_featured) VALUES
            (tenant_uuid, cat_snacks, 'Potato Chips', 'رقائق البطاطس', 'Chips de pomme de terre', 150.00, 90, 'bag', 0.15, 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=400&h=400&fit=crop', 130.00, true),
            (tenant_uuid, cat_snacks, 'Chocolate Bar', 'لوح شوكولاتة', 'Tablette de chocolat', 200.00, 60, 'bar', 0.1, 'https://images.unsplash.com/photo-1511381939415-e44015466834?w=400&h=400&fit=crop', NULL, false),
            (tenant_uuid, cat_snacks, 'Cookies Pack', 'علبة بسكويت', 'Paquet de biscuits', 180.00, 45, 'pack', 0.25, 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=400&h=400&fit=crop', NULL, false),
            (tenant_uuid, cat_snacks, 'Mixed Nuts 250g', 'مكسرات مشكلة 250غ', 'Fruits secs mélangés 250g', 400.00, 30, 'pack', 0.25, 'https://images.unsplash.com/photo-1599599810769-bcde5a160d32?w=400&h=400&fit=crop', NULL, true);
        END IF;
        
        -- Frozen Foods
        IF cat_frozen IS NOT NULL THEN
            INSERT INTO products (tenant_id, category_id, name, name_ar, name_fr, price, stock_quantity, unit, weight, image_url, sale_price, is_featured) VALUES
            (tenant_uuid, cat_frozen, 'Frozen Vegetables Mix', 'خضار مجمدة مشكلة', 'Légumes surgelés mélangés', 220.00, 35, 'bag', 0.5, 'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=400&h=400&fit=crop', NULL, false),
            (tenant_uuid, cat_frozen, 'Vanilla Ice Cream', 'آيس كريم فانيليا', 'Crème glacée vanille', 350.00, 25, 'tub', 0.5, 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=400&h=400&fit=crop', 300.00, true),
            (tenant_uuid, cat_frozen, 'Frozen Fries 1kg', 'بطاطس مجمدة 1 كلغ', 'Frites surgelées 1kg', 280.00, 40, 'bag', 1.0, 'https://images.unsplash.com/photo-1518013431117-eb1465fa5752?w=400&h=400&fit=crop', NULL, false);
        END IF;
        
        -- Oils & Fats
        IF cat_oils IS NOT NULL THEN
            INSERT INTO products (tenant_id, category_id, name, name_ar, name_fr, price, stock_quantity, unit, weight, image_url, sale_price, is_featured) VALUES
            (tenant_uuid, cat_oils, 'Olive Oil 1L', 'زيت زيتون 1 لتر', 'Huile d''olive 1L', 850.00, 30, 'bottle', 1.0, 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&h=400&fit=crop', 800.00, true),
            (tenant_uuid, cat_oils, 'Vegetable Oil 1L', 'زيت نباتي 1 لتر', 'Huile végétale 1L', 320.00, 50, 'bottle', 1.0, 'https://images.unsplash.com/photo-1608181831042-c5f1f7a99f6d?w=400&h=400&fit=crop', NULL, false),
            (tenant_uuid, cat_oils, 'Butter 250g', 'زبدة 250غ', 'Beurre 250g', 280.00, 35, 'pack', 0.25, 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=400&h=400&fit=crop', NULL, false);
        END IF;
        
        -- Breakfast & Spreads
        IF cat_breakfast IS NOT NULL THEN
            INSERT INTO products (tenant_id, category_id, name, name_ar, name_fr, price, stock_quantity, unit, weight, image_url, sale_price, is_featured) VALUES
            (tenant_uuid, cat_breakfast, 'Strawberry Jam 370g', 'مربى الفراولة 370غ', 'Confiture de fraise 370g', 280.00, 40, 'jar', 0.37, 'https://images.unsplash.com/photo-1599490659213-e2b9527bd087?w=400&h=400&fit=crop', NULL, true),
            (tenant_uuid, cat_breakfast, 'Honey 500g', 'عسل 500غ', 'Miel 500g', 650.00, 20, 'jar', 0.5, 'https://images.unsplash.com/photo-1587049352846-4a222e784210?w=400&h=400&fit=crop', 600.00, true),
            (tenant_uuid, cat_breakfast, 'Nutella 400g', 'نوتيلا 400غ', 'Nutella 400g', 580.00, 30, 'jar', 0.4, 'https://images.unsplash.com/photo-1625869016774-3a92be2ae2cd?w=400&h=400&fit=crop', NULL, false),
            (tenant_uuid, cat_breakfast, 'Corn Flakes 500g', 'كورن فليكس 500غ', 'Corn flakes 500g', 320.00, 45, 'box', 0.5, 'https://images.unsplash.com/photo-1626200419199-391ae4be7a41?w=400&h=400&fit=crop', NULL, false);
        END IF;
        
        RAISE NOTICE 'Successfully added sample products for new categories';
    END IF;
END $$;
