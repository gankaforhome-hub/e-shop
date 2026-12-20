-- The audit log is append-only: rows are never updated, and deleted only by the retention purge
-- (AuditRetentionService) or the dev reset script, which first run
-- `SELECT set_config('app.audit_purge', 'on', true)` in the same transaction.
CREATE FUNCTION audit_logs_append_only() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' AND current_setting('app.audit_purge', true) = 'on' THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'audit_logs is append-only (%)', TG_OP;
END;
$$;

CREATE TRIGGER audit_logs_append_only
BEFORE UPDATE OR DELETE ON "audit_logs"
FOR EACH ROW EXECUTE FUNCTION audit_logs_append_only();
