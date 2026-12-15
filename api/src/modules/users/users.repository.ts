import type { UserDto } from '@manager-social/shared';
import { auditStatement } from '../../db/audit';
import type { AuditEvent } from '../../db/audit';
import { matchesDatabaseError, RepositoryConflictError } from '../../db/errors';

const columns = 'id,email,name,role,active,must_change_password,last_login_at,created_at';
export interface UserWrite {
  name: string;
  role: UserDto['role'];
  active: boolean;
}

export function createUsersRepository(db: D1Database) {
  return {
    async list(): Promise<UserDto[]> {
      return (await db.prepare(`SELECT ${columns} FROM users ORDER BY name, email`).all<UserDto>()).results;
    },
    findById(id: string): Promise<UserDto | null> {
      return db.prepare(`SELECT ${columns} FROM users WHERE id = ?`).bind(id).first<UserDto>();
    },
    async create(
      input: { id: string; email: string; passwordHash: string } & Pick<UserWrite, 'name' | 'role'>,
      audit: AuditEvent
    ): Promise<void> {
      try {
        await db.batch([
          db
            .prepare('INSERT INTO users(id,email,name,password_hash,role,active,must_change_password) VALUES (?,?,?,?,?,1,1)')
            .bind(input.id, input.email, input.name, input.passwordHash, input.role),
          auditStatement(db, audit)
        ]);
      } catch (error) {
        if (matchesDatabaseError(error, /UNIQUE constraint failed: users\.email/i)) throw new RepositoryConflictError('user_email', error);
        throw error;
      }
    },
    // Revocation uses the stored role in the same transaction as the update.
    async update(id: string, input: UserWrite, audit: AuditEvent): Promise<void> {
      await db.batch([
        db
          .prepare('DELETE FROM sessions WHERE user_id = ? AND EXISTS (SELECT 1 FROM users WHERE id = ? AND (role != ? OR ? = 0))')
          .bind(id, id, input.role, Number(input.active)),
        db.prepare('UPDATE users SET name = ?, role = ?, active = ? WHERE id = ?').bind(input.name, input.role, Number(input.active), id),
        auditStatement(db, audit)
      ]);
    },
    async resetPassword(id: string, passwordHash: string, audit: AuditEvent): Promise<void> {
      await db.batch([
        db
          .prepare('UPDATE users SET password_hash = ?, must_change_password = 1, password_changed_at = unixepoch() WHERE id = ?')
          .bind(passwordHash, id),
        db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id),
        auditStatement(db, audit)
      ]);
    },
    async revokeSessions(id: string, audit: AuditEvent): Promise<void> {
      await db.batch([db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id), auditStatement(db, audit)]);
    }
  };
}
export type UsersRepository = ReturnType<typeof createUsersRepository>;
