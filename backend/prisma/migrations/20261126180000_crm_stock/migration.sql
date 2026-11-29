-- CRM -> site stock: the CRM reserve, the reconciliation log, stock jobs (commerce-integration.md §6). Additive only.
-- AlterTable
ALTER TABLE "product_variants" ADD COLUMN     "crm_reserved" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "sync_runs" (
    "id" TEXT NOT NULL,
    "provider" VARCHAR(32) NOT NULL,
    "kind" VARCHAR(32) NOT NULL,
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMPTZ,
    "checked" INTEGER NOT NULL DEFAULT 0,
    "changed" INTEGER NOT NULL DEFAULT 0,
    "repriced" INTEGER NOT NULL DEFAULT 0,
    "errors" JSONB NOT NULL DEFAULT '[]',

    CONSTRAINT "sync_runs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sync_runs_provider_kind_started_at_idx" ON "sync_runs"("provider", "kind", "started_at");


-- Checks
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_crm_reserved_check" CHECK ("crm_reserved" >= 0);
ALTER TABLE "sync_runs" ADD CONSTRAINT "sync_runs_kind_check" CHECK ("kind" IN ('reconcile'));
ALTER TABLE "integration_jobs" DROP CONSTRAINT "integration_jobs_type_check";
ALTER TABLE "integration_jobs" ADD CONSTRAINT "integration_jobs_type_check" CHECK ("type" IN ('product.push', 'stock.refresh'));
