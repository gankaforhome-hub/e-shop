-- Zoom into the focal point (CMS crop frame smaller than the whole cover crop). Additive.
-- AlterTable
ALTER TABLE "media" ADD COLUMN     "zoom" DOUBLE PRECISION NOT NULL DEFAULT 1;

ALTER TABLE "media" ADD CONSTRAINT "media_zoom_check" CHECK ("zoom" >= 1 AND "zoom" <= 3);
