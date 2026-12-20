import { Hono } from 'hono';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';
import { authenticate, passwordChangeCleared, superAdmin } from '../../middleware/auth';
import { validationHook } from '../../lib/validation';
import type { AppEnv } from '../../types';
import { createGoogleSheet, sheetCsv } from './google-sheet-export';

export const socialContent = new Hono<AppEnv>();
socialContent.use('*', authenticate, passwordChangeCleared, superAdmin);

socialContent.get('/dashboard/post-counts', async (c) => {
  const now = new Date();
  const currentMonth = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
  const months = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(currentMonth);
    date.setUTCMonth(date.getUTCMonth() - (11 - index));
    return date.toISOString().slice(0, 7);
  });
  const firstMonth = months[0];
  const rows = await c.env.DB.prepare(
    `SELECT month, count(*) AS count FROM (
       SELECT CASE WHEN published_precision='date' THEN substr(published_at,1,7)
         ELSE strftime('%Y-%m', published_at, '+7 hours') END AS month
       FROM social_posts WHERE published_at IS NOT NULL
     ) WHERE month >= ? AND month <= ? GROUP BY month`
  )
    .bind(firstMonth, months[11])
    .all<{ month: string; count: number }>();
  const counts = new Map(rows.results.map((row) => [row.month, row.count]));
  const data = months.map((month) => ({ month, count: counts.get(month) ?? 0 }));
  return c.json({ data: { months: data, total: data.reduce((total, item) => total + item.count, 0) } });
});

function pageNumber(value: string | undefined): number {
  const n = Number(value ?? '1');
  return Number.isInteger(n) && n > 0 ? Math.min(n, 100000) : 1;
}
const postSelect = `p.*,g.name AS group_name,sc.name AS category_name,sp.name AS platform_name,a.display_name AS author_name,
  (SELECT count(*) FROM social_comments c WHERE c.post_id=p.id) AS comments_imported,
  (SELECT interactions FROM social_observations o WHERE o.post_id=p.id AND o.observed_trusted=1 AND o.interactions IS NOT NULL ORDER BY o.observed_at DESC LIMIT 1) AS interactions,
  (SELECT likes FROM social_observations o WHERE o.post_id=p.id AND o.observed_trusted=1 AND o.likes IS NOT NULL ORDER BY o.observed_at DESC LIMIT 1) AS likes,
  (SELECT shares FROM social_observations o WHERE o.post_id=p.id AND o.observed_trusted=1 AND o.shares IS NOT NULL ORDER BY o.observed_at DESC LIMIT 1) AS shares,
  (SELECT comments_reported FROM social_observations o WHERE o.post_id=p.id AND o.observed_trusted=1 AND o.comments_reported IS NOT NULL ORDER BY o.observed_at DESC LIMIT 1) AS comments_reported,
  (SELECT views FROM social_observations o WHERE o.post_id=p.id AND o.observed_trusted=1 AND o.views IS NOT NULL ORDER BY o.observed_at DESC LIMIT 1) AS views,
  (SELECT max(observed_at) FROM social_observations o WHERE o.post_id=p.id AND o.observed_trusted=1) AS latest_observed_at`;
const postFrom = `FROM social_posts p JOIN social_platforms sp ON sp.id=p.platform_id LEFT JOIN social_groups g ON g.id=p.group_id LEFT JOIN social_categories sc ON sc.id=p.category_id LEFT JOIN social_authors a ON a.id=p.author_id`;

socialContent.get('/groups', async (c) => {
  const platform = c.req.query('platformId');
  const query = platform ? 'SELECT * FROM social_groups WHERE platform_id=? ORDER BY name' : 'SELECT * FROM social_groups ORDER BY name';
  return c.json({
    data: (
      await c.env.DB.prepare(query)
        .bind(...(platform ? [platform] : []))
        .all()
    ).results
  });
});

const groupInput = z.object({
  platformId: z.string().trim().min(1),
  externalId: z.string().trim().min(1).max(256).nullable().optional(),
  name: z.string().trim().min(1).max(500)
});
socialContent.post('/groups', zValidator('json', groupInput, validationHook), async (c) => {
  const input = c.req.valid('json');
  const platform = await c.env.DB.prepare('SELECT id FROM social_platforms WHERE id=?').bind(input.platformId).first();
  if (!platform) return c.json({ error: { code: 'NOT_FOUND' } }, 404);
  const id = crypto.randomUUID();
  try {
    await c.env.DB.prepare('INSERT INTO social_groups(id,platform_id,external_id,name) VALUES (?,?,?,?)')
      .bind(id, input.platformId, input.externalId ?? null, input.name)
      .run();
  } catch (error) {
    if (String(error).includes('UNIQUE')) return c.json({ error: { code: 'CONFLICT' } }, 409);
    throw error;
  }
  return c.json({ data: await c.env.DB.prepare('SELECT * FROM social_groups WHERE id=?').bind(id).first() }, 201);
});
socialContent.patch('/groups/:id', zValidator('json', groupInput.pick({ name: true }), validationHook), async (c) => {
  const result = await c.env.DB.prepare('UPDATE social_groups SET name=? WHERE id=?')
    .bind(c.req.valid('json').name, c.req.param('id'))
    .run();
  if (!result.meta.changes) return c.json({ error: { code: 'NOT_FOUND' } }, 404);
  return c.json({ data: await c.env.DB.prepare('SELECT * FROM social_groups WHERE id=?').bind(c.req.param('id')).first() });
});
socialContent.post('/groups/:id/delete', async (c) => {
  const id = c.req.param('id');
  const result = await c.env.DB.prepare(
    'DELETE FROM social_groups WHERE id=? AND NOT EXISTS (SELECT 1 FROM social_posts WHERE group_id=?) AND NOT EXISTS (SELECT 1 FROM social_authors WHERE group_id=?)'
  )
    .bind(id, id, id)
    .run();
  if (!result.meta.changes) {
    const exists = await c.env.DB.prepare('SELECT id FROM social_groups WHERE id=?').bind(id).first();
    return c.json({ error: { code: exists ? 'IN_USE' : 'NOT_FOUND' } }, exists ? 409 : 404);
  }
  return c.json({ data: { id } });
});

const categoryInput = z.object({ name: z.string().trim().min(1).max(120) });
socialContent.get('/categories', async (c) => {
  return c.json({ data: (await c.env.DB.prepare('SELECT * FROM social_categories ORDER BY name').all()).results });
});
socialContent.post('/categories', zValidator('json', categoryInput, validationHook), async (c) => {
  const id = crypto.randomUUID();
  try {
    await c.env.DB.prepare('INSERT INTO social_categories(id,name) VALUES (?,?)').bind(id, c.req.valid('json').name).run();
  } catch (error) {
    if (String(error).includes('UNIQUE')) return c.json({ error: { code: 'CONFLICT' } }, 409);
    throw error;
  }
  return c.json({ data: await c.env.DB.prepare('SELECT * FROM social_categories WHERE id=?').bind(id).first() }, 201);
});
socialContent.patch('/categories/:id', zValidator('json', categoryInput, validationHook), async (c) => {
  const id = c.req.param('id');
  const name = c.req.valid('json').name;
  try {
    const results = await c.env.DB.batch([
      c.env.DB.prepare('UPDATE social_categories SET name=? WHERE id=?').bind(name, id),
      c.env.DB.prepare('UPDATE social_posts SET category=? WHERE category_id=?').bind(name, id)
    ]);
    if (!results[0]?.meta.changes) return c.json({ error: { code: 'NOT_FOUND' } }, 404);
  } catch (error) {
    if (String(error).includes('UNIQUE')) return c.json({ error: { code: 'CONFLICT' } }, 409);
    throw error;
  }
  return c.json({ data: await c.env.DB.prepare('SELECT * FROM social_categories WHERE id=?').bind(id).first() });
});
socialContent.post('/categories/:id/delete', async (c) => {
  const id = c.req.param('id');
  const result = await c.env.DB.prepare(
    'DELETE FROM social_categories WHERE id=? AND NOT EXISTS (SELECT 1 FROM social_posts WHERE category_id=?) AND NOT EXISTS (SELECT 1 FROM social_authors WHERE category_id=?)'
  )
    .bind(id, id, id)
    .run();
  if (!result.meta.changes) {
    const exists = await c.env.DB.prepare('SELECT id FROM social_categories WHERE id=?').bind(id).first();
    return c.json({ error: { code: exists ? 'IN_USE' : 'NOT_FOUND' } }, exists ? 409 : 404);
  }
  return c.json({ data: { id } });
});

function postFilters(query: (key: string) => string | undefined) {
  const filters = ['1=1'];
  const values: (string | number)[] = [];
  for (const [param, column] of [
    ['platformId', 'p.platform_id'],
    ['groupId', 'p.group_id'],
    ['categoryId', 'p.category_id']
  ] as const) {
    const value = query(param);
    if (value) {
      filters.push(`${column}=?`);
      values.push(value);
    }
  }
  const from = query('from');
  const to = query('to');
  if (from) {
    filters.push('substr(p.published_at,1,10)>=?');
    values.push(from);
  }
  if (to) {
    filters.push('substr(p.published_at,1,10)<=?');
    values.push(to);
  }
  if (query('follow') === 'true') filters.push('p.is_follow=1');
  return { where: filters.join(' AND '), values };
}

socialContent.get('/posts', async (c) => {
  const { where, values } = postFilters((key) => c.req.query(key));
  const total = await c.env.DB.prepare(`SELECT count(*) AS count ${postFrom} WHERE ${where}`)
    .bind(...values)
    .first<{ count: number }>();
  const page = pageNumber(c.req.query('page'));
  const limit = 20;
  const rows = (
    await c.env.DB.prepare(
      `SELECT ${postSelect} ${postFrom} WHERE ${where} ORDER BY p.published_at DESC,p.created_at DESC,p.id DESC LIMIT ? OFFSET ?`
    )
      .bind(...values, limit, (page - 1) * limit)
      .all()
  ).results;
  return c.json({ data: { items: rows, total: total?.count ?? 0, page, pageSize: limit } });
});

socialContent.post('/posts/export', async (c) => {
  const { GOOGLE_DRIVE_FOLDER_ID: folderId, GOOGLE_SERVICE_ACCOUNT_JSON: credentials } = c.env;
  if (!folderId || !credentials) return c.json({ error: { code: 'SHEET_NOT_CONFIGURED' } }, 503);

  const { where, values } = postFilters((key) => c.req.query(key));
  const columns = [
    ['external_post_id', 'Mã bài viết'],
    ['platform_name', 'Nền tảng'],
    ['group_name', 'Nhóm'],
    ['published_at', 'Ngày đăng'],
    ['author_name', 'Tác giả'],
    ['content', 'Nội dung'],
    ['source_url', 'Liên kết bài gốc'],
    ['interactions', 'Lượt tương tác'],
    ['comments_reported', 'Bình luận tại nguồn'],
    ['comments_imported', 'Bình luận đã nhập']
  ] as const;
  const limit = 500;
  const { results } = await c.env.DB.prepare(
    `SELECT ${postSelect} ${postFrom} WHERE ${where} ORDER BY p.published_at DESC,p.created_at DESC,p.id DESC LIMIT ?`
  )
    .bind(...values, limit + 1)
    .all<Record<string, string | number | null>>();
  if (results.length > limit) return c.json({ error: { code: 'SHEET_EXPORT_LIMIT' } }, 422);
  if (!results.length) return c.json({ error: { code: 'SHEET_EXPORT_EMPTY' } }, 422);
  const csv = sheetCsv([
    columns.map(([, title]) => title),
    ...results.map((row) => columns.map(([key]) => (key === 'author_name' ? row.author_name || row.source_author_name : row[key]) ?? null))
  ]);
  if (new TextEncoder().encode(csv).byteLength > 4 * 1024 * 1024) {
    return c.json({ error: { code: 'SHEET_EXPORT_LIMIT' } }, 422);
  }
  try {
    const url = await createGoogleSheet(folderId, credentials, csv);
    return c.json({ data: { url, count: results.length } }, 201);
  } catch {
    return c.json({ error: { code: 'SHEET_EXPORT_FAILED' } }, 502);
  }
});

socialContent.get('/posts/:id', async (c) => {
  const post = await c.env.DB.prepare(`SELECT ${postSelect} ${postFrom} WHERE p.id=?`).bind(c.req.param('id')).first();
  if (!post) return c.json({ error: { code: 'NOT_FOUND', message: 'Post not found' } }, 404);
  const observations = (
    await c.env.DB.prepare('SELECT * FROM social_observations WHERE post_id=? ORDER BY observed_at DESC,imported_at DESC')
      .bind(c.req.param('id'))
      .all()
  ).results;
  const comments = (
    await c.env.DB.prepare(
      'SELECT c.*,a.display_name AS author_name FROM social_comments c LEFT JOIN social_authors a ON a.id=c.author_id WHERE c.post_id=? ORDER BY c.published_at,c.created_at,c.id'
    )
      .bind(c.req.param('id'))
      .all()
  ).results;
  return c.json({ data: { post, observations, comments } });
});

const postUpdate = z
  .object({
    isFollow: z.boolean().optional(),
    category: z.string().max(120).nullable().optional(),
    categoryId: z.string().nullable().optional(),
    groupId: z.string().nullable().optional(),
    notes: z.string().max(10000).nullable().optional()
  })
  .refine((v) => Object.keys(v).length > 0)
  .refine((v) => v.category === undefined || v.categoryId === undefined);
socialContent.patch('/posts/:id', zValidator('json', postUpdate, validationHook), async (c) => {
  const old = await c.env.DB.prepare('SELECT id,platform_id FROM social_posts WHERE id=?')
    .bind(c.req.param('id'))
    .first<{ id: string; platform_id: string }>();
  if (!old) return c.json({ error: { code: 'NOT_FOUND', message: 'Post not found' } }, 404);
  const input = c.req.valid('json');
  if (input.groupId) {
    const group = await c.env.DB.prepare('SELECT id FROM social_groups WHERE id=? AND platform_id=?')
      .bind(input.groupId, old.platform_id)
      .first();
    if (!group) return c.json({ error: { code: 'INVALID_GROUP' } }, 400);
  }
  let categoryId = input.categoryId;
  if (input.category !== undefined) {
    const name = input.category?.trim() || null;
    if (name) {
      await c.env.DB.prepare('INSERT OR IGNORE INTO social_categories(id,name) VALUES (?,?)').bind(crypto.randomUUID(), name).run();
      categoryId = (await c.env.DB.prepare('SELECT id FROM social_categories WHERE name=?').bind(name).first<{ id: string }>())!.id;
    } else categoryId = null;
  }
  let categoryName: string | null | undefined;
  if (categoryId) {
    const category = await c.env.DB.prepare('SELECT name FROM social_categories WHERE id=?').bind(categoryId).first<{ name: string }>();
    if (!category) return c.json({ error: { code: 'INVALID_CATEGORY' } }, 400);
    categoryName = category.name;
  } else if (categoryId === null) categoryName = null;
  const fields: string[] = [];
  const values: (string | number | null)[] = [];
  if (input.isFollow !== undefined) {
    fields.push('is_follow=?');
    values.push(Number(input.isFollow));
  }
  if (input.notes !== undefined) {
    fields.push('notes=?');
    values.push(input.notes);
  }
  if (input.groupId !== undefined) {
    fields.push('group_id=?', 'group_managed=1');
    values.push(input.groupId);
  }
  if (categoryId !== undefined) {
    fields.push('category_id=?', 'category=?');
    values.push(categoryId, categoryName ?? null);
  }
  await c.env.DB.prepare(`UPDATE social_posts SET ${fields.join(',')},updated_at=unixepoch() WHERE id=?`)
    .bind(...values, old.id)
    .run();
  return c.json({ data: await c.env.DB.prepare(`SELECT ${postSelect} ${postFrom} WHERE p.id=?`).bind(old.id).first() });
});

const authorFields = z.object({
  platformId: z.string().min(1),
  groupId: z.string().nullable().optional(),
  categoryId: z.string().nullable().optional(),
  displayName: z.string().trim().max(500).nullable().optional(),
  externalId: z.string().trim().min(1).max(256).nullable().optional(),
  identityNamespace: z.string().trim().min(1).max(256).nullable().optional(),
  profileUrl: z.url().max(2000).nullable().optional(),
  notes: z.string().max(10000).nullable().optional(),
  identityEvidence: z.string().max(2000).nullable().optional()
});
const authorSchema = authorFields.refine((value) => Boolean(value.externalId) === Boolean(value.identityNamespace));

socialContent.get('/authors', async (c) => {
  const page = pageNumber(c.req.query('page'));
  const filters: string[] = [];
  const values: string[] = [];
  for (const [key, column] of [
    ['platformId', 'a.platform_id'],
    ['groupId', 'a.group_id'],
    ['categoryId', 'a.category_id']
  ] as const) {
    const value = c.req.query(key);
    if (value) {
      filters.push(`${column}=?`);
      values.push(value);
    }
  }
  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  const total = await c.env.DB.prepare(`SELECT count(*) AS count FROM social_authors a ${where}`)
    .bind(...values)
    .first<{ count: number }>();
  const items = (
    await c.env.DB.prepare(
      `SELECT a.*,p.name AS platform_name,g.name AS group_name,sc.name AS category_name FROM social_authors a JOIN social_platforms p ON p.id=a.platform_id LEFT JOIN social_groups g ON g.id=a.group_id LEFT JOIN social_categories sc ON sc.id=a.category_id ${where} ORDER BY a.updated_at DESC,a.id DESC LIMIT 20 OFFSET ?`
    )
      .bind(...values, (page - 1) * 20)
      .all()
  ).results;
  return c.json({ data: { items, total: total?.count ?? 0, page, pageSize: 20 } });
});
socialContent.post('/authors', zValidator('json', authorSchema, validationHook), async (c) => {
  const input = c.req.valid('json');
  if (!(await c.env.DB.prepare('SELECT id FROM social_platforms WHERE id=?').bind(input.platformId).first()))
    return c.json({ error: { code: 'NOT_FOUND', message: 'Platform not found' } }, 404);
  const id = crypto.randomUUID();
  try {
    await c.env.DB.prepare(
      'INSERT INTO social_authors(id,platform_id,display_name,external_id,identity_namespace,profile_url,notes,identity_evidence) VALUES (?,?,?,?,?,?,?,?)'
    )
      .bind(
        id,
        input.platformId,
        input.displayName ?? null,
        input.externalId ?? null,
        input.identityNamespace ?? null,
        input.profileUrl ?? null,
        input.notes ?? null,
        input.identityEvidence ?? null
      )
      .run();
  } catch (error) {
    if (String(error).includes('UNIQUE')) return c.json({ error: { code: 'CONFLICT', message: 'Author identity already exists' } }, 409);
    throw error;
  }
  return c.json({ data: await c.env.DB.prepare('SELECT * FROM social_authors WHERE id=?').bind(id).first() }, 201);
});
socialContent.patch('/authors/:id', zValidator('json', authorFields.partial(), validationHook), async (c) => {
  const old = await c.env.DB.prepare('SELECT * FROM social_authors WHERE id=?')
    .bind(c.req.param('id'))
    .first<Record<string, string | null>>();
  if (!old) return c.json({ error: { code: 'NOT_FOUND', message: 'Author not found' } }, 404);
  const input = c.req.valid('json');
  const platformId = input.platformId ?? old.platform_id!;
  if (platformId !== old.platform_id) return c.json({ error: { code: 'FORBIDDEN', message: 'Author platform cannot change' } }, 403);
  const externalId = input.externalId === undefined ? old.external_id : input.externalId;
  const identityNamespace = input.identityNamespace === undefined ? old.identity_namespace : input.identityNamespace;
  if (Boolean(externalId) !== Boolean(identityNamespace))
    return c.json({ error: { code: 'INVALID_IDENTITY', message: 'ID and namespace must be provided together' } }, 400);
  if (
    input.groupId &&
    !(await c.env.DB.prepare('SELECT id FROM social_groups WHERE id=? AND platform_id=?').bind(input.groupId, platformId).first())
  )
    return c.json({ error: { code: 'INVALID_GROUP' } }, 400);
  if (input.categoryId && !(await c.env.DB.prepare('SELECT id FROM social_categories WHERE id=?').bind(input.categoryId).first()))
    return c.json({ error: { code: 'INVALID_CATEGORY' } }, 400);
  try {
    await c.env.DB.prepare(
      'UPDATE social_authors SET display_name=?,external_id=?,identity_namespace=?,profile_url=?,notes=?,identity_evidence=?,group_id=?,category_id=?,updated_at=unixepoch() WHERE id=?'
    )
      .bind(
        input.displayName === undefined ? old.display_name : input.displayName,
        externalId,
        identityNamespace,
        input.profileUrl === undefined ? old.profile_url : input.profileUrl,
        input.notes === undefined ? old.notes : input.notes,
        input.identityEvidence === undefined ? old.identity_evidence : input.identityEvidence,
        input.groupId === undefined ? old.group_id : input.groupId,
        input.categoryId === undefined ? old.category_id : input.categoryId,
        c.req.param('id')
      )
      .run();
  } catch (error) {
    if (String(error).includes('UNIQUE')) return c.json({ error: { code: 'CONFLICT', message: 'Author identity already exists' } }, 409);
    throw error;
  }
  return c.json({ data: await c.env.DB.prepare('SELECT * FROM social_authors WHERE id=?').bind(c.req.param('id')).first() });
});
socialContent.get('/authors/:id', async (c) => {
  const author = await c.env.DB.prepare(
    'SELECT a.*,p.name AS platform_name,g.name AS group_name,sc.name AS category_name FROM social_authors a JOIN social_platforms p ON p.id=a.platform_id LEFT JOIN social_groups g ON g.id=a.group_id LEFT JOIN social_categories sc ON sc.id=a.category_id WHERE a.id=?'
  )
    .bind(c.req.param('id'))
    .first();
  if (!author) return c.json({ error: { code: 'NOT_FOUND', message: 'Author not found' } }, 404);
  const postPage = pageNumber(c.req.query('postPage'));
  const commentPage = pageNumber(c.req.query('commentPage'));
  const posts = (
    await c.env.DB.prepare(`SELECT ${postSelect} ${postFrom} WHERE p.author_id=? ORDER BY p.published_at DESC,p.id DESC LIMIT 20 OFFSET ?`)
      .bind(c.req.param('id'), (postPage - 1) * 20)
      .all()
  ).results;
  const comments = (
    await c.env.DB.prepare(
      'SELECT c.*,p.content AS post_content,g.name AS group_name FROM social_comments c JOIN social_posts p ON p.id=c.post_id LEFT JOIN social_groups g ON g.id=p.group_id WHERE c.author_id=? ORDER BY c.published_at DESC,c.id DESC LIMIT 20 OFFSET ?'
    )
      .bind(c.req.param('id'), (commentPage - 1) * 20)
      .all()
  ).results;
  const postCount = await c.env.DB.prepare('SELECT count(*) AS count FROM social_posts WHERE author_id=?')
    .bind(c.req.param('id'))
    .first<{ count: number }>();
  const commentCount = await c.env.DB.prepare('SELECT count(*) AS count FROM social_comments WHERE author_id=?')
    .bind(c.req.param('id'))
    .first<{ count: number }>();
  return c.json({
    data: {
      author,
      posts: { items: posts, total: postCount?.count ?? 0, page: postPage },
      comments: { items: comments, total: commentCount?.count ?? 0, page: commentPage }
    }
  });
});

const linkSchema = z.object({ authorId: z.string().min(1).nullable(), evidence: z.string().trim().min(1).max(2000) });
for (const entity of ['posts', 'comments'] as const) {
  socialContent.patch(`/${entity}/:id/author`, zValidator('json', linkSchema, validationHook), async (c) => {
    const table = entity === 'posts' ? 'social_posts' : 'social_comments';
    const old = await c.env.DB.prepare(`SELECT id,platform_id,author_id FROM ${table} WHERE id=?`)
      .bind(c.req.param('id'))
      .first<{ id: string; platform_id: string; author_id: string | null }>();
    if (!old) return c.json({ error: { code: 'NOT_FOUND', message: 'Content not found' } }, 404);
    const input = c.req.valid('json');
    if (
      input.authorId &&
      !(await c.env.DB.prepare('SELECT id FROM social_authors WHERE id=? AND platform_id=?').bind(input.authorId, old.platform_id).first())
    )
      return c.json({ error: { code: 'INVALID_AUTHOR', message: 'Author must belong to the same platform' } }, 400);
    await c.env.DB.batch([
      c.env.DB.prepare(`UPDATE ${table} SET author_id=?,author_link_confirmed=1,updated_at=unixepoch() WHERE id=?`).bind(
        input.authorId,
        old.id
      ),
      c.env.DB.prepare(
        'INSERT INTO social_author_link_audit(id,entity_type,entity_id,old_author_id,new_author_id,actor_user_id,evidence) VALUES (?,?,?,?,?,?,?)'
      ).bind(
        crypto.randomUUID(),
        entity === 'posts' ? 'post' : 'comment',
        old.id,
        old.author_id,
        input.authorId,
        c.get('user').id,
        input.evidence
      )
    ]);
    return c.json({ data: { success: true } });
  });
}
