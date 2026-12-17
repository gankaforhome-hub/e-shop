-- Category SKU codes become two digits (01, 02, …), like the collections' three: numbered from a
-- sequence, editable in the CMS until the category has products. Existing letter codes are
-- renumbered in the CMS order, and the SKUs not yet sent to the CRM follow (sent ones can't change).

ALTER TABLE "categories" DROP CONSTRAINT "categories_sku_code_check";

CREATE SEQUENCE "category_sku_code_seq" AS INTEGER MINVALUE 1 MAXVALUE 99 NO CYCLE;

WITH "numbered" AS (
  SELECT "id", ROW_NUMBER() OVER (ORDER BY "sort_order", "created_at", "id") AS "n"
  FROM "categories"
)
UPDATE "categories"
SET "sku_code" = LPAD("numbered"."n"::TEXT, 2, '0')
FROM "numbered"
WHERE "categories"."id" = "numbered"."id";

SELECT setval(
  '"category_sku_code_seq"',
  GREATEST((SELECT COUNT(*) FROM "categories"), 1),
  (SELECT COUNT(*) FROM "categories") > 0
);

ALTER TABLE "categories"
  ALTER COLUMN "sku_code" SET DATA TYPE VARCHAR(2),
  ALTER COLUMN "sku_code" SET DEFAULT lpad((nextval('category_sku_code_seq'::regclass))::text, 2, '0'::text),
  ALTER COLUMN "sku_code" SET NOT NULL;

ALTER SEQUENCE "category_sku_code_seq" OWNED BY "categories"."sku_code";

ALTER TABLE "categories" ADD CONSTRAINT "categories_sku_code_check" CHECK ("sku_code" ~ '^[0-9]{2}$');

-- Standard SKUs not yet in the CRM: `<collection>-<category>-<product>-<variant>` with the new code,
-- the variant keeps its number. Favorites store the SKU (no FK) and follow it.
CREATE TEMPORARY TABLE "sku_moves" ON COMMIT DROP AS
SELECT
  "v"."id",
  "v"."sku" AS "old_sku",
  "col"."sku_prefix" || '-' || "cat"."sku_code" || '-' || LPAD("p"."sku_sequence"::TEXT, 3, '0') || '-' || RIGHT("v"."sku", 2) AS "new_sku"
FROM "product_variants" "v"
JOIN "products" "p" ON "p"."id" = "v"."product_id"
JOIN "categories" "cat" ON "cat"."id" = "p"."category_id"
JOIN "collections" "col" ON "col"."id" = "p"."collection_id"
WHERE "v"."sku_locked_at" IS NULL
  AND "v"."sku" ~ '^[0-9]{3}-[A-Z]{2,3}-[0-9]{3}-[0-9]{2}$';

UPDATE "product_variants" "v"
SET "sku" = "m"."new_sku"
FROM "sku_moves" "m"
WHERE "v"."id" = "m"."id";

UPDATE "customer_favorites" "f"
SET "sku" = "m"."new_sku"
FROM "sku_moves" "m"
WHERE "f"."sku" = "m"."old_sku";

DROP TABLE "sku_moves";
