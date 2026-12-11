import type { CurrentUser } from '@manager-social/shared';
import { auditStatement } from '../../db/audit';
import type { AuditEvent } from '../../db/audit';

interface LoginUser {
  id: string;
  password_hash: string;
  active: number;
}

export function createAuthRepository(db: D1Database) {
  return {
    async recordLoginAttempt(key: string, now: number, windowSeconds: number): Promise<number> {
      // Atomic upsert keeps concurrent attempts in the same rate-limit bucket.
      const result = await db
        .prepare(
          `INSERT INTO login_attempts(key,attempts,expires_at) VALUES (?,1,?)
        ON CONFLICT(key) DO UPDATE SET attempts = CASE WHEN expires_at <= ? THEN 1 ELSE attempts + 1 END,
        expires_at = CASE WHEN expires_at <= ? THEN ? ELSE expires_at END RETURNING attempts`
        )
        .bind(key, now + windowSeconds, now, now, now + windowSeconds)
        .first<{ attempts: number }>();
      if (!result) throw new Error('Login attempt was not recorded');
      return result.attempts;
    },
    findLoginUser(email: string): Promise<LoginUser | null> {
      return db.prepare('SELECT id,password_hash,active FROM users WHERE email = ?').bind(email).first<LoginUser>();
    },
    async createSession(input: { id: string; userId: string; expiresAt: number; now: number; attemptKey: string }): Promise<void> {
      await db.batch([
        db.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(input.now),
        db.prepare('DELETE FROM login_attempts WHERE expires_at <= ? OR key = ?').bind(input.now, input.attemptKey),
        db.prepare('INSERT INTO sessions(id,user_id,expires_at) VALUES (?,?,?)').bind(input.id, input.userId, input.expiresAt),
        db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').bind(input.now, input.userId)
      ]);
    },
    async findSessionUser(sessionId: string, userId: string): Promise<CurrentUser | null> {
      const row = await db
        .prepare(
          `SELECT u.id, u.name, u.email, u.role, u.must_change_password FROM users u JOIN sessions s ON s.user_id = u.id
        WHERE s.id = ? AND u.id = ? AND s.expires_at > unixepoch() AND u.active = 1`
        )
        .bind(sessionId, userId)
        .first<Omit<CurrentUser, 'mustChangePassword'> & { must_change_password: number }>();
      if (!row) return null;
      const { must_change_password: mustChange, ...user } = row;
      return { ...user, mustChangePassword: mustChange === 1 };
    },
    async findPasswordHash(userId: string): Promise<string | null> {
      const row = await db.prepare('SELECT password_hash FROM users WHERE id = ?').bind(userId).first<{ password_hash: string }>();
      return row?.password_hash ?? null;
    },
    // Changing the password signs the user out everywhere except the current session.
    async changePassword(
      input: { userId: string; passwordHash: string; keepSessionId: string; now: number },
      audit: AuditEvent
    ): Promise<void> {
      await db.batch([
        db
          .prepare('UPDATE users SET password_hash = ?, must_change_password = 0, password_changed_at = ? WHERE id = ?')
          .bind(input.passwordHash, input.now, input.userId),
        db.prepare('DELETE FROM sessions WHERE user_id = ? AND id != ?').bind(input.userId, input.keepSessionId),
        auditStatement(db, audit)
      ]);
    },
    async revokeSession(sessionId: string, userId: string): Promise<void> {
      await db.prepare('DELETE FROM sessions WHERE id = ? AND user_id = ?').bind(sessionId, userId).run();
    }
  };
}

export type AuthRepository = ReturnType<typeof createAuthRepository>;
