-- Add full-text search capabilities for products

-- Add tsvector columns for search
ALTER TABLE products ADD COLUMN IF NOT EXISTS search_vector_ar tsvector;
ALTER TABLE products ADD COLUMN IF NOT EXISTS search_vector_fr tsvector;

-- Function to update Arabic search vector
CREATE OR REPLACE FUNCTION products_search_vector_ar_update()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector_ar :=
    setweight(to_tsvector('arabic', COALESCE(NEW.name_ar, '')), 'A') ||
    setweight(to_tsvector('arabic', COALESCE(NEW.description_ar, '')), 'B');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to update French search vector
CREATE OR REPLACE FUNCTION products_search_vector_fr_update()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector_fr :=
    setweight(to_tsvector('french', COALESCE(NEW.name_fr, '')), 'A') ||
    setweight(to_tsvector('french', COALESCE(NEW.description_fr, '')), 'B');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers to automatically update search vectors
CREATE TRIGGER products_search_vector_ar_trigger
  BEFORE INSERT OR UPDATE OF name_ar, description_ar
  ON products
  FOR EACH ROW
  EXECUTE FUNCTION products_search_vector_ar_update();

CREATE TRIGGER products_search_vector_fr_trigger
  BEFORE INSERT OR UPDATE OF name_fr, description_fr
  ON products
  FOR EACH ROW
  EXECUTE FUNCTION products_search_vector_fr_update();

-- Create GIN indexes for fast full-text search
CREATE INDEX IF NOT EXISTS idx_products_search_ar ON products USING GIN(search_vector_ar);
CREATE INDEX IF NOT EXISTS idx_products_search_fr ON products USING GIN(search_vector_fr);

-- Update existing products with search vectors
UPDATE products SET
  search_vector_ar =
    setweight(to_tsvector('arabic', COALESCE(name_ar, '')), 'A') ||
    setweight(to_tsvector('arabic', COALESCE(description_ar, '')), 'B'),
  search_vector_fr =
    setweight(to_tsvector('french', COALESCE(name_fr, '')), 'A') ||
    setweight(to_tsvector('french', COALESCE(description_fr, '')), 'B')
WHERE search_vector_ar IS NULL OR search_vector_fr IS NULL;

-- Create search function for easy querying
CREATE OR REPLACE FUNCTION search_products_ar(
  search_query TEXT,
  p_tenant_id UUID DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  name_ar VARCHAR,
  description_ar TEXT,
  price NUMERIC,
  image_url TEXT,
  rank REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.name_ar,
    p.description_ar,
    p.price,
    p.image_url,
    ts_rank(p.search_vector_ar, websearch_to_tsquery('arabic', search_query)) AS rank
  FROM products p
  WHERE
    p.search_vector_ar @@ websearch_to_tsquery('arabic', search_query)
    AND p.is_active = true
    AND (p_tenant_id IS NULL OR p.tenant_id = p_tenant_id)
  ORDER BY rank DESC;
END;
$$ LANGUAGE plpgsql STABLE;

CREATE OR REPLACE FUNCTION search_products_fr(
  search_query TEXT,
  p_tenant_id UUID DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  name_fr VARCHAR,
  description_fr TEXT,
  price NUMERIC,
  image_url TEXT,
  rank REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.name_fr,
    p.description_fr,
    p.price,
    p.image_url,
    ts_rank(p.search_vector_fr, websearch_to_tsquery('french', search_query)) AS rank
  FROM products p
  WHERE
    p.search_vector_fr @@ websearch_to_tsquery('french', search_query)
    AND p.is_active = true
    AND (p_tenant_id IS NULL OR p.tenant_id = p_tenant_id)
  ORDER BY rank DESC;
END;
$$ LANGUAGE plpgsql STABLE;
