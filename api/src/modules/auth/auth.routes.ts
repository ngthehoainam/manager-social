import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { changePasswordSchema, loginSchema } from '@manager-social/shared';
import { setCookie, deleteCookie } from 'hono/cookie';
import { authenticate } from '../../middleware/auth';
import type { AppEnv } from '../../types';
import { validationHook } from '../../lib/validation';
import { sessionLifetimeSeconds } from './auth.service';

export const auth = new Hono<AppEnv>();
auth.post('/login', zValidator('json', loginSchema, validationHook), async (c) => {
  const result = await c.get('services').auth.login(c.req.valid('json'), c.req.header('CF-Connecting-IP'));
  setCookie(c, 'tv_session', result.token, {
    httpOnly: true,
    secure: c.env.APP_ENV !== 'development',
    sameSite: 'Lax',
    path: '/',
    maxAge: sessionLifetimeSeconds
  });
  return c.json({ data: { expiresAt: result.expiresAt } });
});
auth.get('/me', authenticate, (c) => c.json({ data: c.get('user') }));
auth.post('/change-password', authenticate, zValidator('json', changePasswordSchema, validationHook), async (c) => {
  await c.get('services').auth.changePassword(c.get('user'), c.get('sessionId'), c.req.valid('json'), c.get('requestId'));
  return c.json({ data: { success: true } });
});
auth.post('/logout', authenticate, async (c) => {
  await c.get('services').auth.logout(c.get('sessionId'), c.get('user').id);
  deleteCookie(c, 'tv_session', { path: '/', secure: c.env.APP_ENV !== 'development', httpOnly: true, sameSite: 'Lax' });
  return c.json({ data: { success: true } });
});
