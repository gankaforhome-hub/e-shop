-- F1 (customer-data-design.md): date of birth and saved favorites. Additive only.
ALTER TABLE "customers" ADD COLUMN "birth_date" DATE;
ALTER TABLE "customers"
  ADD CONSTRAINT "customers_birth_date_check" CHECK ("birth_date" IS NULL OR "birth_date" >= DATE '1900-01-01');

CREATE TABLE "customer_favorites" (
  "sku" VARCHAR(64) NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "customer_id" TEXT NOT NULL,
  CONSTRAINT "customer_favorites_pkey" PRIMARY KEY ("customer_id", "sku"),
  CONSTRAINT "customer_favorites_sku_check" CHECK ("sku" ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$')
);

CREATE INDEX "customer_favorites_customer_id_created_at_idx" ON "customer_favorites"("customer_id", "created_at");
CREATE INDEX "customer_favorites_sku_idx" ON "customer_favorites"("sku");

ALTER TABLE "customer_favorites"
  ADD CONSTRAINT "customer_favorites_customer_id_fkey" FOREIGN KEY ("customer_id")
  REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
