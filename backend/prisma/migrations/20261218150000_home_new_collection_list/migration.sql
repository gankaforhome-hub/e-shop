-- The home "New collection" block becomes a list of entries (drafts) with at most one shown.
-- The single-row tables of 20261218120000_home_new_collection were never filled outside dev.
DROP TABLE "home_new_collection_translations";
DROP TABLE "home_new_collection";

CREATE TABLE "home_new_collections" (
    "id" TEXT NOT NULL,
    "collection_id" TEXT,
    "left_image_id" TEXT,
    "right_image_id" TEXT,
    "release_date" DATE,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "home_new_collections_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "home_new_collection_translations" (
    "new_collection_id" TEXT NOT NULL,
    "language_code" "locale" NOT NULL,
    "subtitle" VARCHAR(120),
    "teaser" VARCHAR(60),

    CONSTRAINT "home_new_collection_translations_pkey" PRIMARY KEY ("new_collection_id","language_code")
);

CREATE INDEX "home_new_collections_collection_id_idx" ON "home_new_collections"("collection_id");

-- At most one entry is on the storefront
CREATE UNIQUE INDEX "home_new_collections_one_active" ON "home_new_collections"("is_active") WHERE "is_active";

ALTER TABLE "home_new_collections" ADD CONSTRAINT "home_new_collections_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "collections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Media in use can't be deleted (like covers and banners)
ALTER TABLE "home_new_collections" ADD CONSTRAINT "home_new_collections_left_image_id_fkey" FOREIGN KEY ("left_image_id") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "home_new_collections" ADD CONSTRAINT "home_new_collections_right_image_id_fkey" FOREIGN KEY ("right_image_id") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "home_new_collection_translations" ADD CONSTRAINT "home_new_collection_translations_new_collection_id_fkey" FOREIGN KEY ("new_collection_id") REFERENCES "home_new_collections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Only the API (table owner) reads them; no Data API access
ALTER TABLE "home_new_collections" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "home_new_collection_translations" ENABLE ROW LEVEL SECURITY;
