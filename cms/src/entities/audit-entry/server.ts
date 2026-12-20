// Server-only entry: keeps the DAL out of client bundles that import `@/entities/audit-entry`
export { AUDIT_PAGE_SIZE, getAuditLog } from './api/get-audit-log';
