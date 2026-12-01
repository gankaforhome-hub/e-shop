-- The "Other" category for products that fit no other category; chosen like any other one.
-- Data only and idempotent: skipped when the slug or the SKU code is already taken. Goes last,
-- active, without an image (stays out of the home list). Linked to the CRM later from the CMS.
WITH new_category AS (
  INSERT INTO "categories" ("id", "slug", "sort_order", "is_active", "sku_code", "updated_at")
  SELECT gen_random_uuid()::text, 'other', COALESCE(MAX("sort_order"), 0) + 1, true, 'OT', CURRENT_TIMESTAMP
  FROM "categories"
  -- HAVING, not WHERE: an aggregate without GROUP BY always yields one row
  HAVING NOT EXISTS (
    SELECT 1 FROM "categories" WHERE "slug" = 'other' OR "sku_code" = 'OT'
  )
  RETURNING "id"
)
-- UNION ALL would resolve the literals to text: cast them to the enum
INSERT INTO "category_translations" ("category_id", "language_code", "title", "description")
SELECT "id", 'uk'::"locale", 'Інші', 'Товари, які не належать до жодної іншої категорії.' FROM new_category
UNION ALL
SELECT "id", 'en'::"locale", 'Other', 'Products that belong to no other category.' FROM new_category;
