-- Account management: forced password change after admin reset, login/audit metadata.
ALTER TABLE users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0 CHECK (must_change_password IN (0,1));
ALTER TABLE users ADD COLUMN password_changed_at INTEGER;
ALTER TABLE users ADD COLUMN last_login_at INTEGER;
CREATE INDEX audit_logs_actor ON audit_logs(actor_id,created_at);
