-- Products pinned to the home "Recommended" block; the storefront fills the rest with new products
CREATE TABLE "home_featured_products" (
    "product_id" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "home_featured_products_pkey" PRIMARY KEY ("product_id")
);

-- "You may also like" of a product page picked in the CMS; one-way
CREATE TABLE "product_recommendations" (
    "product_id" TEXT NOT NULL,
    "recommended_id" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "product_recommendations_pkey" PRIMARY KEY ("product_id","recommended_id"),
    CONSTRAINT "product_recommendations_not_self" CHECK ("product_id" <> "recommended_id")
);

CREATE INDEX "product_recommendations_recommended_id_idx" ON "product_recommendations"("recommended_id");

ALTER TABLE "home_featured_products" ADD CONSTRAINT "home_featured_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "product_recommendations" ADD CONSTRAINT "product_recommendations_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "product_recommendations" ADD CONSTRAINT "product_recommendations_recommended_id_fkey" FOREIGN KEY ("recommended_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Only the API (table owner) reads them; no Data API access
ALTER TABLE "home_featured_products" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "product_recommendations" ENABLE ROW LEVEL SECURITY;
