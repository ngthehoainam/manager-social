import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { bodyLimit } from 'hono/body-limit';
import { secureHeaders } from 'hono/secure-headers';
import { auth } from './modules/auth/auth.routes';
import { users } from './modules/users/users.routes';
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
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method) && c.req.header('Origin') !== c.env.WEB_ORIGIN) {
    throw new HTTPException(403, { message: 'Untrusted request origin' });
  }
  await next();
});
app.get('/health', (c) => c.json({ data: { status: 'ok', service: 'tamviet-api' } }));
app.use('/api/v1/*', async (c, next) => {
  c.set('services', createServices(c.env.DB, c.env.JWT_SECRET));
  await next();
});
app.route('/api/v1/auth', auth);
app.route('/api/v1/users', users);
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
