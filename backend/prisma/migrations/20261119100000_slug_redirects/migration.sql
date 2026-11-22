-- Old slugs of collections and categories (slug-redirects in categories-design.md). Additive only.
CREATE TABLE "slug_redirects" (
  "id" TEXT NOT NULL,
  "entity_type" VARCHAR(32) NOT NULL,
  "language_code" "locale" NOT NULL,
  "old_slug" VARCHAR(100) NOT NULL,
  "entity_id" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "slug_redirects_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "slug_redirects_entity_type_check" CHECK ("entity_type" IN ('collection', 'category')),
  CONSTRAINT "slug_redirects_old_slug_check" CHECK ("old_slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
CREATE UNIQUE INDEX "slug_redirects_entity_type_language_code_old_slug_key" ON "slug_redirects"("entity_type", "language_code", "old_slug");
CREATE INDEX "slug_redirects_entity_type_entity_id_idx" ON "slug_redirects"("entity_type", "entity_id");
