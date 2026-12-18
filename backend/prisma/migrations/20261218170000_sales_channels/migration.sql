-- Where products are sold besides the site (Instagram, a shop…); the site stays products.show_on_site
CREATE TABLE "sales_channels" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "sales_channels_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "sales_channels_name_key" ON "sales_channels"("name");

CREATE TABLE "product_sales_channels" (
    "product_id" TEXT NOT NULL,
    "channel_id" TEXT NOT NULL,

    CONSTRAINT "product_sales_channels_pkey" PRIMARY KEY ("product_id","channel_id")
);

CREATE INDEX "product_sales_channels_channel_id_idx" ON "product_sales_channels"("channel_id");

ALTER TABLE "product_sales_channels" ADD CONSTRAINT "product_sales_channels_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- A channel in use can't be deleted
ALTER TABLE "product_sales_channels" ADD CONSTRAINT "product_sales_channels_channel_id_fkey" FOREIGN KEY ("channel_id") REFERENCES "sales_channels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
