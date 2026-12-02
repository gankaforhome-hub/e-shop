-- A product sold only through the CRM (Instagram, phone): pushed to the CRM, never shown on the storefront
ALTER TABLE "products" ADD COLUMN "show_on_site" BOOLEAN NOT NULL DEFAULT true;
