-- CMS -> CRM push: links and the outbox (commerce-integration.md §5, §11). Additive only.
-- CreateEnum
CREATE TYPE "integration_job_status" AS ENUM ('PENDING', 'RUNNING', 'DONE', 'FAILED');

-- CreateTable
CREATE TABLE "external_refs" (
    "id" TEXT NOT NULL,
    "provider" VARCHAR(32) NOT NULL,
    "entity_type" VARCHAR(32) NOT NULL,
    "entity_id" TEXT NOT NULL,
    "external_id" VARCHAR(64) NOT NULL,
    "pushed_hash" VARCHAR(64),
    "synced_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "external_refs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_jobs" (
    "id" TEXT NOT NULL,
    "provider" VARCHAR(32) NOT NULL,
    "type" VARCHAR(40) NOT NULL,
    "entity_id" TEXT NOT NULL,
    "status" "integration_job_status" NOT NULL DEFAULT 'PENDING',
    "revision" INTEGER NOT NULL DEFAULT 1,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "next_run_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "locked_at" TIMESTAMPTZ,
    "last_error" VARCHAR(500),
    "done_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "integration_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "external_refs_provider_entity_type_entity_id_key" ON "external_refs"("provider", "entity_type", "entity_id");

-- CreateIndex
CREATE UNIQUE INDEX "external_refs_provider_entity_type_external_id_key" ON "external_refs"("provider", "entity_type", "external_id");

-- CreateIndex
CREATE INDEX "integration_jobs_status_next_run_at_idx" ON "integration_jobs"("status", "next_run_at");

-- CreateIndex
CREATE UNIQUE INDEX "integration_jobs_provider_type_entity_id_key" ON "integration_jobs"("provider", "type", "entity_id");


-- Checks
ALTER TABLE "external_refs" ADD CONSTRAINT "external_refs_entity_type_check" CHECK ("entity_type" IN ('product', 'variant'));
ALTER TABLE "integration_jobs" ADD CONSTRAINT "integration_jobs_type_check" CHECK ("type" IN ('product.push'));
ALTER TABLE "integration_jobs" ADD CONSTRAINT "integration_jobs_counts_check" CHECK ("revision" >= 1 AND "attempts" >= 0);
