-- The home "New collection" block (below "Recommended"): one row, edited in the CMS
CREATE TABLE "home_new_collection" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "collection_id" TEXT,
    "left_image_id" TEXT,
    "right_image_id" TEXT,
    "release_date" DATE,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "home_new_collection_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "home_new_collection_single_row" CHECK ("id" = 1)
);

CREATE TABLE "home_new_collection_translations" (
    "block_id" INTEGER NOT NULL,
    "language_code" "locale" NOT NULL,
    "subtitle" VARCHAR(120),
    "teaser" VARCHAR(60),

    CONSTRAINT "home_new_collection_translations_pkey" PRIMARY KEY ("block_id","language_code")
);

ALTER TABLE "home_new_collection" ADD CONSTRAINT "home_new_collection_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "collections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Media in use can't be deleted (like covers and banners)
ALTER TABLE "home_new_collection" ADD CONSTRAINT "home_new_collection_left_image_id_fkey" FOREIGN KEY ("left_image_id") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "home_new_collection" ADD CONSTRAINT "home_new_collection_right_image_id_fkey" FOREIGN KEY ("right_image_id") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "home_new_collection_translations" ADD CONSTRAINT "home_new_collection_translations_block_id_fkey" FOREIGN KEY ("block_id") REFERENCES "home_new_collection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Only the API (table owner) reads them; no Data API access
ALTER TABLE "home_new_collection" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "home_new_collection_translations" ENABLE ROW LEVEL SECURITY;
