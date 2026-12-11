export interface AuditEvent {
  actorId: string;
  requestId: string;
  action: 'create' | 'update' | 'reset_password' | 'change_password' | 'revoke_sessions';
  entityType: 'user';
  entityId: string;
}

// Included in the same D1 batch as the business write, never committed separately.
export function auditStatement(db: D1Database, event: AuditEvent): D1PreparedStatement {
  return db
    .prepare('INSERT INTO audit_logs(id,actor_id,action,entity_type,entity_id,request_id) VALUES (?,?,?,?,?,?)')
    .bind(crypto.randomUUID(), event.actorId, event.action, event.entityType, event.entityId, event.requestId);
}
