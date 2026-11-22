-- Site categories (categories-design.md): a mirror of the CRM categories, the site categories and
-- their texts. Additive only.
CREATE TABLE "external_categories" (
  "id" TEXT NOT NULL,
  "provider" VARCHAR(32) NOT NULL,
  "external_id" VARCHAR(64) NOT NULL,
  "name" VARCHAR(255) NOT NULL,
  "last_seen_at" TIMESTAMPTZ NOT NULL,
  "missing_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL,
  CONSTRAINT "external_categories_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "external_categories_provider_external_id_key" ON "external_categories"("provider", "external_id");

CREATE TABLE "categories" (
  "id" TEXT NOT NULL,
  "slug" VARCHAR(100) NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "is_active" BOOLEAN NOT NULL DEFAULT false,
  "image_id" TEXT,
  "external_category_id" TEXT,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL,
  CONSTRAINT "categories_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "categories_slug_check" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");
CREATE UNIQUE INDEX "categories_external_category_id_key" ON "categories"("external_category_id");
CREATE INDEX "categories_is_active_sort_order_idx" ON "categories"("is_active", "sort_order");

CREATE TABLE "category_translations" (
  "category_id" TEXT NOT NULL,
  "language_code" "locale" NOT NULL,
  "title" VARCHAR(100) NOT NULL,
  "description" TEXT NOT NULL,
  "image_alt" VARCHAR(250),
  "meta_title" VARCHAR(120),
  "meta_description" VARCHAR(320),
  CONSTRAINT "category_translations_pkey" PRIMARY KEY ("category_id", "language_code")
);

ALTER TABLE "categories"
  ADD CONSTRAINT "categories_image_id_fkey" FOREIGN KEY ("image_id")
  REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "categories"
  ADD CONSTRAINT "categories_external_category_id_fkey" FOREIGN KEY ("external_category_id")
  REFERENCES "external_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "category_translations"
  ADD CONSTRAINT "category_translations_category_id_fkey" FOREIGN KEY ("category_id")
  REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;
