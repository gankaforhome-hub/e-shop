-- F2 (customer-data-design.md): saved delivery addresses. Additive only.
CREATE TYPE "delivery_region" AS ENUM ('UA', 'INTERNATIONAL');
CREATE TYPE "delivery_method" AS ENUM (
  'NOVA_POSHTA_BRANCH', 'NOVA_POSHTA_LOCKER', 'NOVA_POSHTA_COURIER', 'SCHEDULED_COURIER', 'UKRPOSHTA_INTERNATIONAL'
);

CREATE TABLE "customer_addresses" (
  "id" TEXT NOT NULL,
  "region" "delivery_region" NOT NULL,
  "delivery_method" "delivery_method" NOT NULL,
  "recipient_first_name" VARCHAR(100) NOT NULL,
  "recipient_last_name" VARCHAR(100) NOT NULL,
  "recipient_phone" VARCHAR(20) NOT NULL,
  "city" VARCHAR(100) NOT NULL,
  "warehouse_label" VARCHAR(200),
  "warehouse_ref" VARCHAR(64),
  "street" VARCHAR(100),
  "house" VARCHAR(20),
  "flat" VARCHAR(20),
  "country" VARCHAR(100),
  "postal_code" VARCHAR(20),
  "address_line" VARCHAR(200),
  "is_default" BOOLEAN NOT NULL DEFAULT false,
  "deleted_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL,
  "customer_id" TEXT NOT NULL,
  CONSTRAINT "customer_addresses_pkey" PRIMARY KEY ("id"),
  -- The method matches the region and carries its own fields
  CONSTRAINT "customer_addresses_method_check" CHECK (
    ("delivery_method" IN ('NOVA_POSHTA_BRANCH', 'NOVA_POSHTA_LOCKER')
      AND "region" = 'UA' AND "warehouse_label" IS NOT NULL)
    OR ("delivery_method" IN ('NOVA_POSHTA_COURIER', 'SCHEDULED_COURIER')
      AND "region" = 'UA' AND "street" IS NOT NULL AND "house" IS NOT NULL)
    OR ("delivery_method" = 'UKRPOSHTA_INTERNATIONAL'
      AND "region" = 'INTERNATIONAL' AND "country" IS NOT NULL AND "address_line" IS NOT NULL)
  )
);

CREATE INDEX "customer_addresses_customer_id_deleted_at_idx" ON "customer_addresses"("customer_id", "deleted_at");
-- One default address per customer among the live ones
CREATE UNIQUE INDEX "customer_addresses_one_default_idx" ON "customer_addresses"("customer_id")
  WHERE "is_default" AND "deleted_at" IS NULL;

ALTER TABLE "customer_addresses"
  ADD CONSTRAINT "customer_addresses_customer_id_fkey" FOREIGN KEY ("customer_id")
  REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
