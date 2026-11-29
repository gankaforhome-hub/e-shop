-- Products, variants and the attribute dictionary (products-design.md). Additive only.
-- CreateEnum
CREATE TYPE "attribute_type" AS ENUM ('ENUM', 'MULTI_ENUM', 'NUMBER', 'BOOLEAN');

-- CreateEnum
CREATE TYPE "attribute_level" AS ENUM ('PRODUCT', 'VARIANT');

-- CreateEnum
CREATE TYPE "product_status" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "product_badge" AS ENUM ('BESTSELLER', 'LIMITED', 'MOST_POPULAR');

-- CreateEnum
CREATE TYPE "media_fit" AS ENUM ('CONTAIN', 'COVER');

-- AlterTable
ALTER TABLE "categories" ADD COLUMN     "sku_code" VARCHAR(3);

-- AlterTable
ALTER TABLE "collections" ADD COLUMN     "product_sku_counter" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "attributes" (
    "key" VARCHAR(50) NOT NULL,
    "type" "attribute_type" NOT NULL,
    "level" "attribute_level" NOT NULL,
    "unit" VARCHAR(16),
    "is_filterable" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "attributes_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "attribute_translations" (
    "attribute_key" VARCHAR(50) NOT NULL,
    "language_code" "locale" NOT NULL,
    "name" VARCHAR(80) NOT NULL,

    CONSTRAINT "attribute_translations_pkey" PRIMARY KEY ("attribute_key","language_code")
);

-- CreateTable
CREATE TABLE "attribute_values" (
    "id" TEXT NOT NULL,
    "attribute_key" VARCHAR(50) NOT NULL,
    "value_key" VARCHAR(50) NOT NULL,
    "swatch" VARCHAR(7),
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "attribute_values_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attribute_value_translations" (
    "value_id" TEXT NOT NULL,
    "language_code" "locale" NOT NULL,
    "label" VARCHAR(80) NOT NULL,

    CONSTRAINT "attribute_value_translations_pkey" PRIMARY KEY ("value_id","language_code")
);

-- CreateTable
CREATE TABLE "category_attributes" (
    "category_id" TEXT NOT NULL,
    "attribute_key" VARCHAR(50) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "category_attributes_pkey" PRIMARY KEY ("category_id","attribute_key")
);

-- CreateTable
CREATE TABLE "products" (
    "id" TEXT NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "status" "product_status" NOT NULL DEFAULT 'DRAFT',
    "category_id" TEXT NOT NULL,
    "collection_id" TEXT NOT NULL,
    "sku_sequence" INTEGER NOT NULL,
    "variant_sku_counter" INTEGER NOT NULL DEFAULT 0,
    "badges" "product_badge"[] DEFAULT ARRAY[]::"product_badge"[],
    "published_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_translations" (
    "product_id" TEXT NOT NULL,
    "language_code" "locale" NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "description" TEXT NOT NULL,
    "characteristics" JSONB NOT NULL DEFAULT '[]',
    "meta_title" VARCHAR(120),
    "meta_description" VARCHAR(320),

    CONSTRAINT "product_translations_pkey" PRIMARY KEY ("product_id","language_code")
);

-- CreateTable
CREATE TABLE "product_media" (
    "product_id" TEXT NOT NULL,
    "media_id" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,
    "object_fit" "media_fit" NOT NULL DEFAULT 'COVER',

    CONSTRAINT "product_media_pkey" PRIMARY KEY ("product_id","media_id")
);

-- CreateTable
CREATE TABLE "product_attribute_values" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "attribute_key" VARCHAR(50) NOT NULL,
    "value_id" TEXT,
    "number_value" DECIMAL(10,2),
    "bool_value" BOOLEAN,

    CONSTRAINT "product_attribute_values_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_variants" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "sku" VARCHAR(64) NOT NULL,
    "sku_locked_at" TIMESTAMPTZ,
    "price" INTEGER NOT NULL,
    "compare_at_price" INTEGER,
    "sort_order" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "allow_preorder" BOOLEAN NOT NULL DEFAULT false,
    "preorder_until" DATE,
    "stock" INTEGER NOT NULL DEFAULT 0,
    "reserved" INTEGER NOT NULL DEFAULT 0,
    "stock_synced_at" TIMESTAMPTZ,
    "weight_grams" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "product_variants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "variant_attribute_values" (
    "id" TEXT NOT NULL,
    "variant_id" TEXT NOT NULL,
    "attribute_key" VARCHAR(50) NOT NULL,
    "value_id" TEXT,
    "number_value" DECIMAL(10,2),
    "bool_value" BOOLEAN,

    CONSTRAINT "variant_attribute_values_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "variant_media" (
    "variant_id" TEXT NOT NULL,
    "media_id" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "variant_media_pkey" PRIMARY KEY ("variant_id","media_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "attribute_values_attribute_key_value_key_key" ON "attribute_values"("attribute_key", "value_key");

-- CreateIndex
CREATE UNIQUE INDEX "products_slug_key" ON "products"("slug");

-- CreateIndex
CREATE INDEX "products_status_published_at_idx" ON "products"("status", "published_at");

-- CreateIndex
CREATE INDEX "products_category_id_idx" ON "products"("category_id");

-- CreateIndex
CREATE UNIQUE INDEX "products_collection_id_sku_sequence_key" ON "products"("collection_id", "sku_sequence");

-- CreateIndex
CREATE INDEX "product_attribute_values_product_id_idx" ON "product_attribute_values"("product_id");

-- CreateIndex
CREATE INDEX "product_attribute_values_attribute_key_value_id_idx" ON "product_attribute_values"("attribute_key", "value_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_variants_sku_key" ON "product_variants"("sku");

-- CreateIndex
CREATE INDEX "product_variants_product_id_sort_order_idx" ON "product_variants"("product_id", "sort_order");

-- CreateIndex
CREATE INDEX "variant_attribute_values_variant_id_idx" ON "variant_attribute_values"("variant_id");

-- CreateIndex
CREATE INDEX "variant_attribute_values_attribute_key_value_id_idx" ON "variant_attribute_values"("attribute_key", "value_id");

-- CreateIndex
CREATE UNIQUE INDEX "categories_sku_code_key" ON "categories"("sku_code");

-- AddForeignKey
ALTER TABLE "attribute_translations" ADD CONSTRAINT "attribute_translations_attribute_key_fkey" FOREIGN KEY ("attribute_key") REFERENCES "attributes"("key") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attribute_values" ADD CONSTRAINT "attribute_values_attribute_key_fkey" FOREIGN KEY ("attribute_key") REFERENCES "attributes"("key") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attribute_value_translations" ADD CONSTRAINT "attribute_value_translations_value_id_fkey" FOREIGN KEY ("value_id") REFERENCES "attribute_values"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "category_attributes" ADD CONSTRAINT "category_attributes_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "category_attributes" ADD CONSTRAINT "category_attributes_attribute_key_fkey" FOREIGN KEY ("attribute_key") REFERENCES "attributes"("key") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "collections"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_translations" ADD CONSTRAINT "product_translations_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_media" ADD CONSTRAINT "product_media_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_media" ADD CONSTRAINT "product_media_media_id_fkey" FOREIGN KEY ("media_id") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_attribute_values" ADD CONSTRAINT "product_attribute_values_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_attribute_values" ADD CONSTRAINT "product_attribute_values_attribute_key_fkey" FOREIGN KEY ("attribute_key") REFERENCES "attributes"("key") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_attribute_values" ADD CONSTRAINT "product_attribute_values_value_id_fkey" FOREIGN KEY ("value_id") REFERENCES "attribute_values"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "variant_attribute_values" ADD CONSTRAINT "variant_attribute_values_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "variant_attribute_values" ADD CONSTRAINT "variant_attribute_values_attribute_key_fkey" FOREIGN KEY ("attribute_key") REFERENCES "attributes"("key") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "variant_attribute_values" ADD CONSTRAINT "variant_attribute_values_value_id_fkey" FOREIGN KEY ("value_id") REFERENCES "attribute_values"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "variant_media" ADD CONSTRAINT "variant_media_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "variant_media" ADD CONSTRAINT "variant_media_media_id_fkey" FOREIGN KEY ("media_id") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Rules Prisma can't express
ALTER TABLE "categories" ADD CONSTRAINT "categories_sku_code_check" CHECK ("sku_code" ~ '^[A-Z]{2,3}$');
ALTER TABLE "collections" ADD CONSTRAINT "collections_product_sku_counter_check" CHECK ("product_sku_counter" BETWEEN 0 AND 999);

ALTER TABLE "attributes" ADD CONSTRAINT "attributes_key_check" CHECK ("key" ~ '^[a-z][a-zA-Z0-9]*$');
ALTER TABLE "attributes" ADD CONSTRAINT "attributes_unit_check" CHECK ("unit" IS NULL OR "type" = 'NUMBER');
ALTER TABLE "attribute_values" ADD CONSTRAINT "attribute_values_value_key_check" CHECK ("value_key" ~ '^[a-z0-9]+([_-][a-z0-9]+)*$');
ALTER TABLE "attribute_values" ADD CONSTRAINT "attribute_values_swatch_check" CHECK ("swatch" IS NULL OR "swatch" ~ '^#[0-9a-fA-F]{6}$');

ALTER TABLE "products" ADD CONSTRAINT "products_slug_check" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
ALTER TABLE "products" ADD CONSTRAINT "products_sku_sequence_check" CHECK ("sku_sequence" BETWEEN 1 AND 999);
ALTER TABLE "products" ADD CONSTRAINT "products_variant_sku_counter_check" CHECK ("variant_sku_counter" BETWEEN 0 AND 99);

ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_sku_check" CHECK ("sku" ~ '^[A-Z0-9]+(-[A-Z0-9]+)*$');
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_price_check" CHECK ("price" > 0);
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_compare_at_price_check" CHECK ("compare_at_price" IS NULL OR "compare_at_price" > "price");
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_stock_check" CHECK ("stock" >= 0 AND "reserved" >= 0);
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_weight_check" CHECK ("weight_grams" IS NULL OR "weight_grams" > 0);

-- An attribute row holds exactly one kind of value
ALTER TABLE "product_attribute_values" ADD CONSTRAINT "product_attribute_values_one_value_check"
  CHECK (num_nonnulls("value_id", "number_value", "bool_value") = 1);
ALTER TABLE "variant_attribute_values" ADD CONSTRAINT "variant_attribute_values_one_value_check"
  CHECK (num_nonnulls("value_id", "number_value", "bool_value") = 1);

-- One row per list value, one row per number / yes-no attribute
CREATE UNIQUE INDEX "product_attribute_values_value_key" ON "product_attribute_values"("product_id", "attribute_key", "value_id") WHERE "value_id" IS NOT NULL;
CREATE UNIQUE INDEX "product_attribute_values_scalar_key" ON "product_attribute_values"("product_id", "attribute_key") WHERE "value_id" IS NULL;
CREATE UNIQUE INDEX "variant_attribute_values_value_key" ON "variant_attribute_values"("variant_id", "attribute_key", "value_id") WHERE "value_id" IS NOT NULL;
CREATE UNIQUE INDEX "variant_attribute_values_scalar_key" ON "variant_attribute_values"("variant_id", "attribute_key") WHERE "value_id" IS NULL;

-- Old product addresses lead to the product too
ALTER TABLE "slug_redirects" DROP CONSTRAINT "slug_redirects_entity_type_check";
ALTER TABLE "slug_redirects" ADD CONSTRAINT "slug_redirects_entity_type_check" CHECK ("entity_type" IN ('collection', 'category', 'product'));
