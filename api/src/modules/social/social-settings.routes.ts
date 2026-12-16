import { Hono } from 'hono';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';
import { authenticate, passwordChangeCleared, superAdmin } from '../../middleware/auth';
import { validationHook } from '../../lib/validation';
import { decryptSecret, encryptSecret, randomToken, tokenHash } from './secrets';
import type { AppEnv } from '../../types';

const platformSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^[a-z][a-z0-9_-]{1,39}$/),
  name: z.string().trim().min(1).max(120),
  active: z.boolean().default(true)
});
const connectionSchema = z.object({
  platformId: z.string().min(1),
  connectorType: z.literal('fixture'),
  displayName: z.string().trim().min(1).max(120),
  sourceBaseUrl: z.url().max(2000),
  allowedScopes: z.array(z.enum(['posts:read', 'comments:read'])).min(1),
  secret: z.string().min(1).max(4096),
  secretLabel: z.string().trim().max(120).optional(),
  expiresAt: z.number().int().positive().nullable().optional(),
  active: z.boolean().default(true)
});
const grantSchema = z.object({
  connectionId: z.string().min(1),
  scopes: z.array(z.enum(['source:read', 'import:write'])).min(1),
  expiresAt: z.number().int().positive()
});

type Platform = { id: string; code: string; name: string; active: number; created_at: number; updated_at: number };
type Connection = {
  id: string;
  platform_id: string;
  connector_type: string;
  display_name: string;
  source_base_url: string;
  allowed_scopes: string;
  secret_label: string | null;
  expires_at: number | null;
  active: number;
  revoked_at: number | null;
  created_at: number;
  updated_at: number;
};
type ConnectionSecret = Connection & { encrypted_secret: string; secret_nonce: string; platform_active: number };

function publicConnection(row: Connection) {
  return {
    id: row.id,
    platformId: row.platform_id,
    connectorType: row.connector_type,
    displayName: row.display_name,
    sourceBaseUrl: row.source_base_url,
    allowedScopes: JSON.parse(row.allowed_scopes) as string[],
    secretLabel: row.secret_label,
    expiresAt: row.expires_at,
    active: Boolean(row.active),
    revokedAt: row.revoked_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export const socialSettings = new Hono<AppEnv>();
socialSettings.use('*', authenticate, passwordChangeCleared, superAdmin);

socialSettings.get('/platforms', async (c) =>
  c.json({ data: (await c.env.DB.prepare('SELECT * FROM social_platforms ORDER BY name').all<Platform>()).results })
);
socialSettings.post('/platforms', zValidator('json', platformSchema, validationHook), async (c) => {
  const input = c.req.valid('json');
  const id = crypto.randomUUID();
  const existing = await c.env.DB.prepare('SELECT id FROM social_platforms WHERE code = ?').bind(input.code).first();
  if (existing) return c.json({ error: { code: 'CONFLICT', message: 'Platform code already exists' } }, 409);
  await c.env.DB.prepare('INSERT INTO social_platforms(id,code,name,active) VALUES (?,?,?,?)')
    .bind(id, input.code, input.name, Number(input.active))
    .run();
  return c.json({ data: await c.env.DB.prepare('SELECT * FROM social_platforms WHERE id=?').bind(id).first<Platform>() }, 201);
});
socialSettings.patch('/platforms/:id', zValidator('json', platformSchema.partial(), validationHook), async (c) => {
  const old = await c.env.DB.prepare('SELECT * FROM social_platforms WHERE id=?').bind(c.req.param('id')).first<Platform>();
  if (!old) return c.json({ error: { code: 'NOT_FOUND', message: 'Platform not found' } }, 404);
  const input = c.req.valid('json');
  if (
    input.code &&
    input.code !== old.code &&
    (await c.env.DB.prepare('SELECT id FROM social_platforms WHERE code=?').bind(input.code).first())
  )
    return c.json({ error: { code: 'CONFLICT', message: 'Platform code already exists' } }, 409);
  const enabled = input.active ?? Boolean(old.active);
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE social_platforms SET code=?,name=?,active=?,updated_at=unixepoch() WHERE id=?').bind(
      input.code ?? old.code,
      input.name ?? old.name,
      Number(enabled),
      old.id
    ),
    ...(!enabled
      ? [
          c.env.DB.prepare(
            'UPDATE social_desktop_grants SET revoked_at=unixepoch() WHERE connection_id IN (SELECT id FROM social_connections WHERE platform_id=?) AND revoked_at IS NULL'
          ).bind(old.id)
        ]
      : [])
  ]);
  return c.json({ data: await c.env.DB.prepare('SELECT * FROM social_platforms WHERE id=?').bind(old.id).first<Platform>() });
});

socialSettings.get('/connections', async (c) => {
  const rows = (
    await c.env.DB.prepare(
      'SELECT id,platform_id,connector_type,display_name,source_base_url,allowed_scopes,secret_label,expires_at,active,revoked_at,created_at,updated_at FROM social_connections ORDER BY created_at DESC'
    ).all<Connection>()
  ).results;
  return c.json({ data: rows.map(publicConnection) });
});
socialSettings.post('/connections', zValidator('json', connectionSchema, validationHook), async (c) => {
  const input = c.req.valid('json');
  const platform = await c.env.DB.prepare('SELECT active,code FROM social_platforms WHERE id=?')
    .bind(input.platformId)
    .first<{ active: number; code: string }>();
  if (!platform?.active) return c.json({ error: { code: 'FORBIDDEN', message: 'Platform is unavailable' } }, 403);
  if (platform.code !== 'facebook')
    return c.json({ error: { code: 'UNSUPPORTED_CONNECTOR', message: 'API sync is not supported for this platform' } }, 400);
  if (!c.env.SOCIAL_SECRET_KEY) return c.json({ error: { code: 'NOT_CONFIGURED', message: 'Social encryption is not configured' } }, 503);
  const secret = await encryptSecret(input.secret, c.env.SOCIAL_SECRET_KEY);
  const id = crypto.randomUUID();
  await c.env.DB.prepare(
    'INSERT INTO social_connections(id,platform_id,connector_type,display_name,source_base_url,allowed_scopes,encrypted_secret,secret_nonce,secret_label,expires_at,active) VALUES (?,?,?,?,?,?,?,?,?,?,?)'
  )
    .bind(
      id,
      input.platformId,
      input.connectorType,
      input.displayName,
      input.sourceBaseUrl,
      JSON.stringify(input.allowedScopes),
      secret.ciphertext,
      secret.nonce,
      input.secretLabel ?? null,
      input.expiresAt ?? null,
      Number(input.active)
    )
    .run();
  const row = await c.env.DB.prepare(
    'SELECT id,platform_id,connector_type,display_name,source_base_url,allowed_scopes,secret_label,expires_at,active,revoked_at,created_at,updated_at FROM social_connections WHERE id=?'
  )
    .bind(id)
    .first<Connection>();
  return c.json({ data: publicConnection(row!) }, 201);
});
socialSettings.patch('/connections/:id', zValidator('json', connectionSchema.partial(), validationHook), async (c) => {
  const old = await c.env.DB.prepare('SELECT * FROM social_connections WHERE id=?').bind(c.req.param('id')).first<ConnectionSecret>();
  if (!old) return c.json({ error: { code: 'NOT_FOUND', message: 'Connection not found' } }, 404);
  if (old.revoked_at) return c.json({ error: { code: 'FORBIDDEN', message: 'Connection is revoked' } }, 403);
  const input = c.req.valid('json');
  const platformId = input.platformId ?? old.platform_id;
  const platform = await c.env.DB.prepare('SELECT active,code FROM social_platforms WHERE id=?')
    .bind(platformId)
    .first<{ active: number; code: string }>();
  if (!platform?.active) return c.json({ error: { code: 'FORBIDDEN', message: 'Platform is unavailable' } }, 403);
  if (platform.code !== 'facebook')
    return c.json({ error: { code: 'UNSUPPORTED_CONNECTOR', message: 'API sync is not supported for this platform' } }, 400);
  if (input.secret && !c.env.SOCIAL_SECRET_KEY)
    return c.json({ error: { code: 'NOT_CONFIGURED', message: 'Social encryption is not configured' } }, 503);
  const encrypted = input.secret
    ? await encryptSecret(input.secret, c.env.SOCIAL_SECRET_KEY)
    : { ciphertext: old.encrypted_secret, nonce: old.secret_nonce };
  const enabled = input.active ?? Boolean(old.active);
  await c.env.DB.batch([
    c.env.DB.prepare(
      'UPDATE social_connections SET platform_id=?,connector_type=?,display_name=?,source_base_url=?,allowed_scopes=?,encrypted_secret=?,secret_nonce=?,secret_label=?,expires_at=?,active=?,updated_at=unixepoch() WHERE id=?'
    ).bind(
      platformId,
      input.connectorType ?? old.connector_type,
      input.displayName ?? old.display_name,
      input.sourceBaseUrl ?? old.source_base_url,
      JSON.stringify(input.allowedScopes ?? JSON.parse(old.allowed_scopes)),
      encrypted.ciphertext,
      encrypted.nonce,
      input.secretLabel ?? old.secret_label,
      input.expiresAt === undefined ? old.expires_at : input.expiresAt,
      Number(enabled),
      old.id
    ),
    ...(!enabled
      ? [
          c.env.DB.prepare('UPDATE social_desktop_grants SET revoked_at=unixepoch() WHERE connection_id=? AND revoked_at IS NULL').bind(
            old.id
          )
        ]
      : [])
  ]);
  const row = await c.env.DB.prepare(
    'SELECT id,platform_id,connector_type,display_name,source_base_url,allowed_scopes,secret_label,expires_at,active,revoked_at,created_at,updated_at FROM social_connections WHERE id=?'
  )
    .bind(old.id)
    .first<Connection>();
  return c.json({ data: publicConnection(row!) });
});
socialSettings.post('/connections/:id/revoke', async (c) => {
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE social_connections SET active=0,revoked_at=unixepoch(),updated_at=unixepoch() WHERE id=?').bind(
      c.req.param('id')
    ),
    c.env.DB.prepare('UPDATE social_desktop_grants SET revoked_at=unixepoch() WHERE connection_id=? AND revoked_at IS NULL').bind(
      c.req.param('id')
    )
  ]);
  return c.json({ data: { success: true } });
});

socialSettings.post('/desktop-grants', zValidator('json', grantSchema, validationHook), async (c) => {
  const input = c.req.valid('json');
  const connection = await c.env.DB.prepare(
    'SELECT sc.active,sc.revoked_at,sc.expires_at,p.active AS platform_active FROM social_connections sc JOIN social_platforms p ON p.id=sc.platform_id WHERE sc.id=?'
  )
    .bind(input.connectionId)
    .first<{ active: number; revoked_at: number | null; expires_at: number | null; platform_active: number }>();
  if (
    !connection?.active ||
    !connection.platform_active ||
    connection.revoked_at ||
    (connection.expires_at && connection.expires_at <= Date.now() / 1000)
  )
    return c.json({ error: { code: 'FORBIDDEN', message: 'Connection is unavailable' } }, 403);
  if (input.expiresAt <= Date.now() / 1000)
    return c.json({ error: { code: 'INVALID_EXPIRY', message: 'Grant must expire in the future' } }, 400);
  const token = randomToken();
  const id = crypto.randomUUID();
  await c.env.DB.prepare('INSERT INTO social_desktop_grants(id,connection_id,token_hash,scopes,expires_at,created_by) VALUES (?,?,?,?,?,?)')
    .bind(id, input.connectionId, await tokenHash(token), JSON.stringify(input.scopes), input.expiresAt, c.get('user').id)
    .run();
  return c.json({ data: { id, token, expiresAt: input.expiresAt, scopes: input.scopes } }, 201);
});
socialSettings.post('/desktop-grants/:id/revoke', async (c) => {
  await c.env.DB.prepare('UPDATE social_desktop_grants SET revoked_at=unixepoch() WHERE id=?').bind(c.req.param('id')).run();
  return c.json({ data: { success: true } });
});

export async function authorizeDesktop(
  c: { req: { header(name: string): string | undefined }; env: AppEnv['Bindings'] },
  scope: 'source:read' | 'import:write',
  connectionId?: string
) {
  const raw = c.req.header('Authorization');
  if (!raw?.startsWith('Bearer ') || !/^[0-9a-f]{64}$/i.test(raw.slice(7))) return { status: 401 as const };
  const row = await c.env.DB.prepare(
    'SELECT g.connection_id,g.scopes,g.expires_at,g.revoked_at,sc.platform_id,sc.connector_type,sc.source_base_url,sc.allowed_scopes,sc.encrypted_secret,sc.secret_nonce,sc.expires_at AS connection_expires_at,sc.active,p.active AS platform_active FROM social_desktop_grants g JOIN social_connections sc ON sc.id=g.connection_id JOIN social_platforms p ON p.id=sc.platform_id WHERE g.token_hash=?'
  )
    .bind(await tokenHash(raw.slice(7)))
    .first<ConnectionSecret & { connection_id: string; scopes: string; connection_expires_at: number | null }>();
  if (!row) return { status: 401 as const };
  if (
    row.revoked_at ||
    (row.expires_at ?? 0) <= Date.now() / 1000 ||
    (row.connection_expires_at && row.connection_expires_at <= Date.now() / 1000) ||
    !row.active ||
    !row.platform_active
  )
    return { status: 403 as const };
  if (connectionId && row.connection_id !== connectionId) return { status: 403 as const };
  if (!(JSON.parse(row.scopes) as string[]).includes(scope)) return { status: 403 as const };
  return { status: 200 as const, connection: row };
}

export async function sourceAccess(
  c: { req: { header(name: string): string | undefined }; env: AppEnv['Bindings'] },
  connectionId: string
) {
  const result = await authorizeDesktop(c, 'source:read', connectionId);
  if (result.status !== 200) return result;
  if (!c.env.SOCIAL_SECRET_KEY) return { status: 503 as const };
  const row = result.connection;
  return {
    status: 200 as const,
    data: {
      connectorType: row.connector_type,
      sourceBaseUrl: row.source_base_url,
      allowedScopes: JSON.parse(row.allowed_scopes) as string[],
      secret: await decryptSecret(row.encrypted_secret, row.secret_nonce, c.env.SOCIAL_SECRET_KEY),
      expiresAt: row.connection_expires_at
    }
  };
}
