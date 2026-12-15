import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { bodyLimit } from 'hono/body-limit';
import { secureHeaders } from 'hono/secure-headers';
import { auth } from './modules/auth/auth.routes';
import { users } from './modules/users/users.routes';
import { socialSettings, sourceAccess, authorizeDesktop } from './modules/social/social-settings.routes';
import { socialContent } from './modules/social/social-content.routes';
import { socialImport, desktopBatchSchema } from './modules/social/social-import.routes';
import { importDesktopBatch } from './modules/social/social-import';
import { createServices } from './services';
import { AppError } from './lib/errors';
import type { AppErrorCode } from './lib/errors';
import type { AppEnv } from './types';

const app = new Hono<AppEnv>();
app.use('*', secureHeaders());
app.use('*', async (c, next) => {
  const requestId = crypto.randomUUID();
  c.set('requestId', requestId);
  c.header('X-Request-ID', requestId);
  c.header('Cache-Control', 'no-store');
  const started = Date.now();
  await next();
  console.log(
    JSON.stringify({ requestId, method: c.req.method, path: c.req.path, status: c.res.status, durationMs: Date.now() - started })
  );
});
app.use(
  '/api/*',
  bodyLimit({
    maxSize: 64 * 1024,
    onError: () => {
      throw new HTTPException(413, { message: 'Request body is too large' });
    }
  })
);
app.use('/api/*', async (c, next) => {
  const desktop =
    c.req.method === 'POST' &&
    (/^\/api\/v1\/desktop\/connections\/[^/]+\/access$/.test(c.req.path) || c.req.path === '/api/v1/desktop/import-batches');
  if (!desktop && !['GET', 'HEAD', 'OPTIONS'].includes(c.req.method) && c.req.header('Origin') !== c.env.WEB_ORIGIN) {
    throw new HTTPException(403, { message: 'Untrusted request origin' });
  }
  await next();
});
app.get('/health', (c) => c.json({ data: { status: 'ok', service: 'manager-social-api' } }));
app.use('/api/v1/*', async (c, next) => {
  c.set('services', createServices(c.env.DB, c.env.JWT_SECRET));
  await next();
});
app.route('/api/v1/auth', auth);
app.route('/api/v1/users', users);
app.route('/api/v1/social', socialSettings);
app.route('/api/v1/social', socialContent);
app.route('/api/v1/social', socialImport);
app.post('/api/v1/desktop/connections/:id/access', async (c) => {
  const result = await sourceAccess(c, c.req.param('id'));
  if (result.status !== 200)
    return c.json(
      { error: { code: result.status === 401 ? 'AUTH_REQUIRED' : 'FORBIDDEN', message: 'Desktop access unavailable' } },
      result.status
    );
  return c.json({ data: result.data });
});
app.post('/api/v1/desktop/import-batches', async (c) => {
  const result = await authorizeDesktop(c, 'import:write');
  if (result.status !== 200)
    return c.json(
      { error: { code: result.status === 401 ? 'AUTH_REQUIRED' : 'FORBIDDEN', message: 'Desktop import unavailable' } },
      result.status
    );
  const input = desktopBatchSchema.safeParse(await c.req.json().catch(() => null));
  if (!input.success) return c.json({ error: { code: 'INVALID_REQUEST', message: 'Invalid import batch' } }, 400);
  const imported = await importDesktopBatch(
    c.env.DB,
    result.connection.connection_id,
    result.connection.platform_id,
    input.data.clientBatchId,
    input.data.entries
  );
  return c.json({ data: imported.data }, imported.status as 200 | 409);
});
app.notFound((c) => c.json({ error: { code: 'NOT_FOUND', message: 'Route not found', requestId: c.get('requestId') } }, 404));
const errorStatuses = {
  AUTH_REQUIRED: 401,
  INVALID_SESSION: 401,
  SESSION_REVOKED: 401,
  AUTH_NOT_CONFIGURED: 503,
  INVALID_CREDENTIALS: 401,
  LOGIN_RATE_LIMITED: 429,
  FORBIDDEN: 403,
  PASSWORD_CHANGE_REQUIRED: 403,
  INVALID_CURRENT_PASSWORD: 400,
  USER_NOT_FOUND: 404,
  USER_EMAIL_EXISTS: 409,
  SELF_MODIFICATION_FORBIDDEN: 403
} as const satisfies Record<AppErrorCode, number>;
app.onError((error, c) => {
  const status = error instanceof AppError ? errorStatuses[error.code] : error instanceof HTTPException ? error.status : 500;
  const message = status < 500 ? error.message : 'An internal error occurred';
  if (status >= 500) console.error(JSON.stringify({ requestId: c.get('requestId'), type: error.name }));
  const code = `HTTP_${status}`;
  return c.json({ error: { code, message, requestId: c.get('requestId') } }, status);
});
export { app };
export default { fetch: app.fetch } satisfies ExportedHandler<AppEnv['Bindings']>;
