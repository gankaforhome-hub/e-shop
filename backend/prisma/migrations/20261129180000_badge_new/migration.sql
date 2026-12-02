-- Manual badges: BESTSELLER is dropped (removed from products that carry it), NEW can be set by hand.
-- Postgres can't drop an enum value, so the type is recreated.
ALTER TYPE "product_badge" RENAME TO "product_badge_old";

CREATE TYPE "product_badge" AS ENUM ('NEW', 'LIMITED', 'MOST_POPULAR');

ALTER TABLE "products" ALTER COLUMN "badges" DROP DEFAULT;
ALTER TABLE "products" ALTER COLUMN "badges" TYPE "product_badge"[]
  USING array_remove("badges"::text[], 'BESTSELLER')::"product_badge"[];
ALTER TABLE "products" ALTER COLUMN "badges" SET DEFAULT ARRAY[]::"product_badge"[];

DROP TYPE "product_badge_old";
