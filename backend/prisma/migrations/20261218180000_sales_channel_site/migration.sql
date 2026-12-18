-- The site becomes a sales channel like the others: a system row (key 'site') replaces products.show_on_site.
-- The storefront shows products linked to it.
ALTER TABLE "sales_channels" ADD COLUMN "key" VARCHAR(20);

CREATE UNIQUE INDEX "sales_channels_key_key" ON "sales_channels"("key");

-- A channel already named "Сайт" becomes the site channel, else it is created (first in the order)
UPDATE "sales_channels" SET "key" = 'site'
WHERE lower("name") = lower('Сайт')
  AND NOT EXISTS (SELECT 1 FROM "sales_channels" WHERE "key" = 'site');

INSERT INTO "sales_channels" ("id", "key", "name", "sort_order", "updated_at")
SELECT gen_random_uuid()::text, 'site', 'Сайт', 0, now()
WHERE NOT EXISTS (SELECT 1 FROM "sales_channels" WHERE "key" = 'site');

INSERT INTO "product_sales_channels" ("product_id", "channel_id")
SELECT p."id", c."id"
FROM "products" p, "sales_channels" c
WHERE p."show_on_site" AND c."key" = 'site'
ON CONFLICT DO NOTHING;

ALTER TABLE "products" DROP COLUMN "show_on_site";
