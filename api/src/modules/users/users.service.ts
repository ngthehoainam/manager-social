import type { CreateUserInput, TemporaryPasswordResult, UpdateUserInput, UserDto } from '@manager-social/shared';
import { assertSuperAdmin } from '../../lib/access';
import type { WriteContext } from '../../lib/access';
import { AppError } from '../../lib/errors';
import { hashPassword } from '../../lib/password';
import { generateTemporaryPassword } from '../../lib/temp-password';
import { RepositoryConflictError } from '../../db/errors';
import type { AuditEvent } from '../../db/audit';
import type { UsersRepository } from './users.repository';

export function createUsersService(repository: UsersRepository) {
  const audit = (context: WriteContext, action: AuditEvent['action'], entityId: string): AuditEvent => ({
    actorId: context.user.id,
    requestId: context.requestId,
    action,
    entityType: 'user',
    entityId
  });
  async function require(id: string): Promise<UserDto> {
    const user = await repository.findById(id);
    if (!user) throw new AppError('USER_NOT_FOUND', 'User not found');
    return user;
  }
  function assertNotSelf(context: WriteContext, id: string) {
    if (context.user.id === id) throw new AppError('SELF_MODIFICATION_FORBIDDEN', 'Use your own profile to manage your account');
  }
  // Because the actor must be an active super admin and cannot modify themself, at least one
  // active super admin always remains; no separate "last admin" check is needed.
  return {
    async list(user: WriteContext['user']) {
      assertSuperAdmin(user);
      return repository.list();
    },
    async create(input: CreateUserInput, context: WriteContext): Promise<TemporaryPasswordResult> {
      assertSuperAdmin(context.user);
      const id = crypto.randomUUID();
      const temporaryPassword = generateTemporaryPassword();
      try {
        await repository.create(
          {
            id,
            email: input.email,
            name: input.name,
            role: input.role,
            passwordHash: await hashPassword(temporaryPassword)
          },
          audit(context, 'create', id)
        );
      } catch (error) {
        if (error instanceof RepositoryConflictError && error.field === 'user_email')
          throw new AppError('USER_EMAIL_EXISTS', 'Email already exists');
        throw error;
      }
      return { user: await require(id), temporaryPassword };
    },
    async update(id: string, input: UpdateUserInput, context: WriteContext): Promise<UserDto> {
      assertSuperAdmin(context.user);
      assertNotSelf(context, id);
      await require(id);
      await repository.update(id, input, audit(context, 'update', id));
      return require(id);
    },
    async resetPassword(id: string, context: WriteContext): Promise<TemporaryPasswordResult> {
      assertSuperAdmin(context.user);
      assertNotSelf(context, id);
      await require(id);
      const temporaryPassword = generateTemporaryPassword();
      await repository.resetPassword(id, await hashPassword(temporaryPassword), audit(context, 'reset_password', id));
      return { user: await require(id), temporaryPassword };
    },
    async revokeSessions(id: string, context: WriteContext): Promise<void> {
      assertSuperAdmin(context.user);
      await require(id);
      await repository.revokeSessions(id, audit(context, 'revoke_sessions', id));
    }
  };
}
