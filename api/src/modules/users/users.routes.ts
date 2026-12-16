import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { createUserSchema, updateUserSchema } from '@manager-social/shared';
import { authenticate, passwordChangeCleared, superAdmin } from '../../middleware/auth';
import { validationHook } from '../../lib/validation';
import type { AppEnv } from '../../types';

export const users = new Hono<AppEnv>();
users.use('*', authenticate, passwordChangeCleared, superAdmin);
users.get('/', async (c) => c.json({ data: await c.get('services').users.list(c.get('user')) }));
users.post('/', zValidator('json', createUserSchema, validationHook), async (c) =>
  c.json({ data: await c.get('services').users.create(c.req.valid('json'), { user: c.get('user'), requestId: c.get('requestId') }) }, 201)
);
users.patch('/:id', zValidator('json', updateUserSchema, validationHook), async (c) =>
  c.json({
    data: await c
      .get('services')
      .users.update(c.req.param('id'), c.req.valid('json'), { user: c.get('user'), requestId: c.get('requestId') })
  })
);
users.post('/:id/reset-password', async (c) =>
  c.json({ data: await c.get('services').users.resetPassword(c.req.param('id'), { user: c.get('user'), requestId: c.get('requestId') }) })
);
users.post('/:id/revoke-sessions', async (c) => {
  await c.get('services').users.revokeSessions(c.req.param('id'), { user: c.get('user'), requestId: c.get('requestId') });
  return c.json({ data: { success: true } });
});
