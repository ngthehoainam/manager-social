import { Hono } from 'hono';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';
import { authenticate, passwordChangeCleared, superAdmin } from '../../middleware/auth';
import { validationHook } from '../../lib/validation';
import { createPreview, confirmPreview } from './social-import';
import type { AppEnv } from '../../types';

export const importEntriesSchema = z
  .array(z.object({ sourceRow: z.number().int().positive(), record: z.unknown() }))
  .min(1)
  .max(100)
  .refine((items) => new Set(items.map((item) => item.sourceRow)).size === items.length);

export const desktopBatchSchema = z.object({ clientBatchId: z.string().min(1).max(120), entries: importEntriesSchema });
export const previewSchema = z.object({ platformId: z.string().min(1), entries: importEntriesSchema });
const directImportSchema = previewSchema.extend({
  importType: z.enum(['post', 'comment']),
  targetPostId: z.string().trim().min(1).optional()
});

export const socialImport = new Hono<AppEnv>();
socialImport.use('*', authenticate, passwordChangeCleared, superAdmin);
socialImport.post('/import-direct', zValidator('json', directImportSchema, validationHook), async (c) => {
  const input = c.req.valid('json');
  const platform = await c.env.DB.prepare('SELECT id,active FROM social_platforms WHERE id=?')
    .bind(input.platformId)
    .first<{ id: string; active: number }>();
  if (!platform?.active) return c.json({ error: { code: 'NOT_FOUND', message: 'Platform unavailable' } }, 404);
  if (input.entries.some(({ record }) => !record || typeof record !== 'object' || (record as { type?: string }).type !== input.importType))
    return c.json({ error: { code: 'INVALID_IMPORT_TYPE', message: 'CSV type does not match selection' } }, 400);
  if (input.importType === 'comment' && !input.targetPostId)
    return c.json({ error: { code: 'POST_REFERENCE', message: 'Post ID is required' } }, 400);
  const targetPost = input.targetPostId
    ? await c.env.DB.prepare('SELECT external_post_id FROM social_posts WHERE platform_id=? AND (id=? OR external_post_id=?)')
        .bind(input.platformId, input.targetPostId, input.targetPostId)
        .first<{ external_post_id: string }>()
    : null;
  if (input.targetPostId && !targetPost) return c.json({ error: { code: 'POST_REFERENCE', message: 'Post not found for platform' } }, 404);
  if (
    targetPost &&
    input.entries.some(({ record }) => (record as { externalPostId?: string }).externalPostId !== targetPost.external_post_id)
  )
    return c.json({ error: { code: 'POST_REFERENCE', message: 'CSV contains comments for a different post' } }, 400);
  const preview = (await createPreview(c.env.DB, input.platformId, c.get('user').id, input.entries)) as { batchId: string };
  const result = await confirmPreview(c.env.DB, preview.batchId, c.get('user').id);
  return c.json({ data: result }, 201);
});
socialImport.post('/import-previews', zValidator('json', previewSchema, validationHook), async (c) => {
  const input = c.req.valid('json');
  const platform = await c.env.DB.prepare('SELECT id,active FROM social_platforms WHERE id=?')
    .bind(input.platformId)
    .first<{ id: string; active: number }>();
  if (!platform?.active) return c.json({ error: { code: 'NOT_FOUND', message: 'Platform unavailable' } }, 404);
  return c.json({ data: await createPreview(c.env.DB, input.platformId, c.get('user').id, input.entries) }, 201);
});
socialImport.post('/import-previews/:id/confirm', async (c) => {
  try {
    const result = await confirmPreview(c.env.DB, c.req.param('id'), c.get('user').id);
    if (!result) return c.json({ error: { code: 'NOT_FOUND', message: 'Preview not found' } }, 404);
    return c.json({ data: result });
  } catch (error) {
    if (String(error).includes('PREVIEW_EXPIRED')) return c.json({ error: { code: 'PREVIEW_EXPIRED', message: 'Preview expired' } }, 409);
    throw error;
  }
});
socialImport.get('/import-batches', async (c) => {
  const items = (
    await c.env.DB.prepare(
      'SELECT id,source,platform_id,connection_id,actor_user_id,status,total_rows,created_rows,updated_rows,duplicate_rows,conflict_rows,error_rows,created_at,completed_at FROM social_import_batches ORDER BY created_at DESC,id DESC LIMIT 100'
    ).all()
  ).results;
  return c.json({ data: items });
});
socialImport.get('/import-batches/:id', async (c) => {
  const batch = await c.env.DB.prepare(
    'SELECT id,source,platform_id,connection_id,actor_user_id,status,total_rows,created_rows,updated_rows,duplicate_rows,conflict_rows,error_rows,created_at,completed_at FROM social_import_batches WHERE id=?'
  )
    .bind(c.req.param('id'))
    .first();
  if (!batch) return c.json({ error: { code: 'NOT_FOUND', message: 'Import not found' } }, 404);
  const rows = (
    await c.env.DB.prepare(
      'SELECT source_row,record_type,status,reason_code,source_ref FROM social_import_rows WHERE batch_id=? ORDER BY source_row'
    )
      .bind(c.req.param('id'))
      .all()
  ).results;
  return c.json({ data: { batch, rows } });
});
