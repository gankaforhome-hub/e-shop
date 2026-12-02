-- One manual badge per product: several stacked badges covered the card photo on mobile,
-- and "new" next to "most popular" contradicts itself. Pre-order stays computed.
-- Products with more than one keep one: LIMITED > NEW > MOST_POPULAR.
UPDATE "products"
SET "badges" = CASE
    WHEN 'LIMITED'::"product_badge" = ANY ("badges") THEN ARRAY['LIMITED']::"product_badge"[]
    WHEN 'NEW'::"product_badge" = ANY ("badges") THEN ARRAY['NEW']::"product_badge"[]
    ELSE ARRAY['MOST_POPULAR']::"product_badge"[]
  END
WHERE cardinality("badges") > 1;

-- "New until" means nothing without NEW
UPDATE "products"
SET "new_until" = NULL
WHERE "new_until" IS NOT NULL
  AND NOT ('NEW'::"product_badge" = ANY ("badges"));

ALTER TABLE "products"
  ADD CONSTRAINT "products_single_badge" CHECK (cardinality("badges") <= 1);
