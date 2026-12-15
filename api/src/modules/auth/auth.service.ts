import type { ChangePasswordInput, CurrentUser, LoginInput } from '@manager-social/shared';
import { sign, verify } from 'hono/jwt';
import { hashPassword, verifyPassword } from '../../lib/password';
import { AppError } from '../../lib/errors';
import type { AuthRepository } from './auth.repository';

export const sessionLifetimeSeconds = 7 * 24 * 3600;
const sha256 = async (value: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');

export function createAuthService(repository: AuthRepository, jwtSecret: string) {
  return {
    async login(input: LoginInput, clientIp?: string): Promise<{ token: string; expiresAt: number }> {
      if (!jwtSecret || jwtSecret.length < 32) throw new AppError('AUTH_NOT_CONFIGURED', 'Authentication is not configured');
      const key = await sha256(input.email);
      const now = Math.floor(Date.now() / 1000);
      // Per-IP bucket stops one client from guessing across many accounts; per-email bucket protects one account.
      if (clientIp && (await repository.recordLoginAttempt(`ip:${await sha256(clientIp)}`, now, 900)) > 50) {
        throw new AppError('LOGIN_RATE_LIMITED', 'Too many login attempts. Try again in 15 minutes.');
      }
      const attempts = await repository.recordLoginAttempt(key, now, 900);
      if (attempts > 10) throw new AppError('LOGIN_RATE_LIMITED', 'Too many login attempts. Try again in 15 minutes.');
      const user = await repository.findLoginUser(input.email);
      // Derive a password even for unknown accounts.
      const valid = user
        ? await verifyPassword(input.password, user.password_hash)
        : (await hashPassword(input.password, 'unknown-account'), false);
      if (!user || !valid || !user.active) throw new AppError('INVALID_CREDENTIALS', 'Invalid email or password');

      const sessionId = crypto.randomUUID();
      const expiresAt = now + sessionLifetimeSeconds;
      const token = await sign(
        { sub: user.id, jti: sessionId, iat: now, exp: expiresAt, iss: 'manager-social-api', aud: 'manager-social-web' },
        jwtSecret,
        'HS256'
      );
      await repository.createSession({ id: sessionId, userId: user.id, expiresAt, now, attemptKey: key });
      return { token, expiresAt };
    },
    async authenticate(token: string | undefined) {
      if (!token) throw new AppError('AUTH_REQUIRED', 'Authentication required');
      let sessionId: string;
      let userId: string;
      try {
        const payload = await verify(token, jwtSecret, 'HS256');
        if (
          payload.iss !== 'manager-social-api' ||
          payload.aud !== 'manager-social-web' ||
          typeof payload.jti !== 'string' ||
          typeof payload.sub !== 'string' ||
          typeof payload.exp !== 'number'
        ) {
          throw new Error('Invalid claims');
        }
        sessionId = payload.jti;
        userId = payload.sub;
      } catch {
        throw new AppError('INVALID_SESSION', 'Invalid or expired session');
      }

      const user = await repository.findSessionUser(sessionId, userId);
      if (!user) throw new AppError('SESSION_REVOKED', 'Session revoked');
      return { user, sessionId };
    },
    async changePassword(user: CurrentUser, sessionId: string, input: ChangePasswordInput, requestId: string): Promise<void> {
      const now = Math.floor(Date.now() / 1000);
      // Shares a bucket with nothing else: guessing the current password of a stolen session is throttled too.
      if ((await repository.recordLoginAttempt(`pw:${user.id}`, now, 900)) > 5)
        throw new AppError('LOGIN_RATE_LIMITED', 'Too many attempts. Try again in 15 minutes.');
      const hash = await repository.findPasswordHash(user.id);
      if (!hash || !(await verifyPassword(input.currentPassword, hash)))
        throw new AppError('INVALID_CURRENT_PASSWORD', 'Current password is incorrect');
      await repository.changePassword(
        { userId: user.id, passwordHash: await hashPassword(input.newPassword), keepSessionId: sessionId, now },
        { actorId: user.id, requestId, action: 'change_password', entityType: 'user', entityId: user.id }
      );
    },
    async logout(sessionId: string, userId: string): Promise<void> {
      await repository.revokeSession(sessionId, userId);
    }
  };
}
