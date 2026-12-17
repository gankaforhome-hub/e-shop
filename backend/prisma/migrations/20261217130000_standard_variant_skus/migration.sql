-- Every SKU not yet in the CRM gets the standard four-block shape `NNN-NN-NNN-NN`
-- (collection prefix, category code, product number, variant number). Variants with other
-- SKUs (seed mocks like `NDP-05-400`) take the next variant numbers of their product in
-- variant order, so numbers never repeat. SKUs already sent to the CRM stay (sku_locked_at).
CREATE TEMP TABLE "sku_moves" AS
SELECT
  v."id",
  v."product_id",
  v."sku" AS "old_sku",
  p."variant_sku_counter"
    + ROW_NUMBER() OVER (PARTITION BY v."product_id" ORDER BY v."sort_order", v."created_at", v."id")
    AS "variant_number",
  col."sku_prefix",
  cat."sku_code",
  p."sku_sequence"
FROM "product_variants" v
JOIN "products" p ON p."id" = v."product_id"
JOIN "collections" col ON col."id" = p."collection_id"
JOIN "categories" cat ON cat."id" = p."category_id"
WHERE v."sku_locked_at" IS NULL
  AND v."sku" !~ '^[0-9]{3}-[0-9]{2}-[0-9]{3}-[0-9]{2}$';

ALTER TABLE "sku_moves" ADD COLUMN "new_sku" TEXT;
UPDATE "sku_moves"
SET "new_sku" = "sku_prefix" || '-' || "sku_code" || '-' || LPAD("sku_sequence"::TEXT, 3, '0')
  || '-' || LPAD("variant_number"::TEXT, 2, '0');

UPDATE "products" p
SET "variant_sku_counter" = m."last_number"
FROM (
  SELECT "product_id", MAX("variant_number") AS "last_number" FROM "sku_moves" GROUP BY "product_id"
) m
WHERE p."id" = m."product_id";

UPDATE "customer_favorites" f
SET "sku" = m."new_sku"
FROM "sku_moves" m
WHERE f."sku" = m."old_sku";

UPDATE "product_variants" v
SET "sku" = m."new_sku"
FROM "sku_moves" m
WHERE v."id" = m."id";

DROP TABLE "sku_moves";
