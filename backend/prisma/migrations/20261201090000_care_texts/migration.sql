-- "Care and use" on the product page: the product's own text, else its category's
ALTER TABLE "product_translations" ADD COLUMN "care" TEXT;
ALTER TABLE "category_translations" ADD COLUMN "care" TEXT;
