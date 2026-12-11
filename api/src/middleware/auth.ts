import { createMiddleware } from 'hono/factory';
import { getCookie } from 'hono/cookie';
import { assertSuperAdmin } from '../lib/access';
import { AppError } from '../lib/errors';
import type { AppEnv } from '../types';

export const authenticate = createMiddleware<AppEnv>(async (c, next) => {
  const session = await c.get('services').auth.authenticate(getCookie(c, 'tv_session'));
  c.set('user', session.user);
  c.set('sessionId', session.sessionId);
  await next();
});

export const superAdmin = createMiddleware<AppEnv>(async (c, next) => {
  assertSuperAdmin(c.get('user'));
  await next();
});

export const passwordChangeCleared = createMiddleware<AppEnv>(async (c, next) => {
  if (c.get('user').mustChangePassword) throw new AppError('PASSWORD_CHANGE_REQUIRED', 'Password change required');
  await next();
});
