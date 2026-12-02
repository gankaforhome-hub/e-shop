-- NEW is set by hand with an optional end instead of the fixed 30 days after the first publication.
-- Show "new" until this moment; null with NEW set: no end
ALTER TABLE "products" ADD COLUMN "new_until" TIMESTAMPTZ;

-- Products the old rule shows as new keep it until the same moment
UPDATE "products"
SET "badges" = array_append("badges", 'NEW'::"product_badge"),
    "new_until" = "published_at" + INTERVAL '30 days'
WHERE "published_at" IS NOT NULL
  AND "published_at" + INTERVAL '30 days' > now()
  AND NOT ('NEW'::"product_badge" = ANY ("badges"));
