-- Manual product order (CMS drag and drop). Additive: existing products keep the storefront order
-- they had (newest publication first), new ones go last.
-- AlterTable
ALTER TABLE "products" ADD COLUMN     "sort_order" INTEGER NOT NULL DEFAULT 0;

-- Backfill: 1-based position in the former order
UPDATE "products" AS p
SET "sort_order" = o.position
FROM (
  SELECT "id",
         ROW_NUMBER() OVER (ORDER BY "published_at" DESC NULLS LAST, "created_at" DESC, "id") AS position
  FROM "products"
) AS o
WHERE p."id" = o."id";

-- CreateIndex
CREATE INDEX "products_sort_order_idx" ON "products"("sort_order");
