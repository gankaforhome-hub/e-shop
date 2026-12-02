-- A product push whose CRM card or offers were deleted in the CRM (found by the reconciliation)
ALTER TYPE "integration_job_status" ADD VALUE 'GONE';
