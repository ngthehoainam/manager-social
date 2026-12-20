import { socialRecordSchema, normalizeSocialDate, type SocialRecordInput } from '@manager-social/shared';

export interface ImportEntry {
  sourceRow: number;
  record: unknown;
}

type RowStatus = 'new' | 'update' | 'duplicate' | 'conflict' | 'error' | 'created' | 'updated';
type Review = { sourceRow: number; status: RowStatus; reasonCode?: string; record?: SocialRecordInput };

function sourceAuthor(record: SocialRecordInput) {
  const author = record.author;
  if (!author) return null;
  const externalId = author.externalId && author.identityNamespace ? author.externalId : null;
  const namespace = externalId ? author.identityNamespace! : null;
  let profileUrl: string | null = null;
  if (author.profileUrl) {
    const url = new URL(author.profileUrl);
    if (url.protocol === 'https:') profileUrl = `${url.origin}${url.pathname}${url.search}`;
  }
  return { displayName: author.displayName ?? null, externalId, namespace, profileUrl };
}

async function authorId(db: D1Database, platformId: string, record: SocialRecordInput): Promise<string | null> {
  const author = sourceAuthor(record);
  if (author?.profileUrl) {
    const platform = await db.prepare('SELECT code FROM social_platforms WHERE id=?').bind(platformId).first<{ code: string }>();
    const host = new URL(author.profileUrl).hostname.toLowerCase();
    const trustedHost = platform?.code === 'facebook' && (host === 'facebook.com' || host.endsWith('.facebook.com'));
    if (!trustedHost) author.profileUrl = null;
  }
  if (!author?.externalId && !author?.profileUrl) return null;
  const byId = author.externalId
    ? await db
        .prepare('SELECT id FROM social_authors WHERE platform_id=? AND identity_namespace=? AND external_id=?')
        .bind(platformId, author.namespace, author.externalId)
        .first<{ id: string }>()
    : null;
  const byUrl = author.profileUrl
    ? await db
        .prepare('SELECT id FROM social_authors WHERE platform_id=? AND profile_url=?')
        .bind(platformId, author.profileUrl)
        .first<{ id: string }>()
    : null;
  if (byId && byUrl && byId.id !== byUrl.id) throw new Error('AUTHOR_IDENTITY_CONFLICT');
  if (byId || byUrl) return (byId ?? byUrl)!.id;
  const id = crypto.randomUUID();
  await db
    .prepare(
      'INSERT OR IGNORE INTO social_authors(id,platform_id,display_name,external_id,identity_namespace,profile_url,identity_evidence) VALUES (?,?,?,?,?,?,?)'
    )
    .bind(id, platformId, author.displayName, author.externalId, author.namespace, author.profileUrl, 'source-import')
    .run();
  const resolved = author.externalId
    ? await db
        .prepare('SELECT id FROM social_authors WHERE platform_id=? AND identity_namespace=? AND external_id=?')
        .bind(platformId, author.namespace, author.externalId)
        .first<{ id: string }>()
    : await db
        .prepare('SELECT id FROM social_authors WHERE platform_id=? AND profile_url=?')
        .bind(platformId, author.profileUrl)
        .first<{ id: string }>();
  if (!resolved) throw new Error('AUTHOR_IDENTITY_CONFLICT');
  return resolved.id;
}

async function groupId(db: D1Database, platformId: string, record: Extract<SocialRecordInput, { type: 'post' }>): Promise<string | null> {
  if (record.groupId) {
    const group = await db
      .prepare('SELECT id FROM social_groups WHERE id=? AND platform_id=?')
      .bind(record.groupId, platformId)
      .first<{ id: string }>();
    if (!group) throw new Error('GROUP_REFERENCE');
    return group.id;
  }
  if (!record.groupExternalId) return null;
  const found = await db
    .prepare('SELECT id FROM social_groups WHERE platform_id=? AND external_id=?')
    .bind(platformId, record.groupExternalId)
    .first<{ id: string }>();
  if (found) return found.id;
  const id = crypto.randomUUID();
  await db
    .prepare('INSERT OR IGNORE INTO social_groups(id,platform_id,external_id,name) VALUES (?,?,?,?)')
    .bind(id, platformId, record.groupExternalId, record.groupName ?? record.groupExternalId)
    .run();
  return (await db
    .prepare('SELECT id FROM social_groups WHERE platform_id=? AND external_id=?')
    .bind(platformId, record.groupExternalId)
    .first<{ id: string }>())!.id;
}

function commentParent(record: Extract<SocialRecordInput, { type: 'comment' }>): { externalId: string | null; rule: string | null } {
  const parent = record.parentExternalCommentId ?? null;
  if (parent !== record.externalCommentId) return { externalId: parent, rule: parent ? 'source-parent' : null };
  if (!record.sourceUrl) throw new Error('PARENT_SELF_REFERENCE');
  const url = new URL(record.sourceUrl);
  const commentId = url.searchParams.get('comment_id');
  const replyId = url.searchParams.get('reply_comment_id');
  if (replyId === record.externalCommentId && commentId && commentId !== record.externalCommentId)
    return { externalId: commentId, rule: 'source-url-reply' };
  if (commentId === record.externalCommentId && !replyId) return { externalId: null, rule: 'source-url-root' };
  throw new Error('PARENT_SELF_REFERENCE');
}

function safeReason(error: unknown): string {
  const reason = String(error instanceof Error ? error.message : error);
  return [
    'AUTHOR_IDENTITY_CONFLICT',
    'GROUP_REFERENCE',
    'POST_REFERENCE',
    'PARENT_REFERENCE',
    'PARENT_SELF_REFERENCE',
    'AUTHOR_LINK_CONFLICT',
    'METRIC_ORDER_CONFLICT'
  ].includes(reason)
    ? reason
    : 'INVALID_ROW';
}

export async function reviewEntry(
  db: D1Database,
  platformId: string,
  entry: ImportEntry,
  stagedComments: ReadonlySet<string> = new Set()
): Promise<Review> {
  const parsed = socialRecordSchema.safeParse(entry.record);
  if (!parsed.success) return { sourceRow: entry.sourceRow, status: 'error', reasonCode: 'INVALID_ROW' };
  const record = parsed.data;
  try {
    normalizeSocialDate(record.publishedAt, record.sourceTimezone);
    if (record.type === 'post') {
      if (
        record.groupId &&
        !(await db.prepare('SELECT id FROM social_groups WHERE id=? AND platform_id=?').bind(record.groupId, platformId).first())
      )
        throw new Error('GROUP_REFERENCE');
      const existing = await db
        .prepare(
          'SELECT id,content,source_url,published_at,group_id,source_author_name,source_author_external_id,source_author_profile_url,author_id,author_link_confirmed FROM social_posts WHERE platform_id=? AND external_post_id=?'
        )
        .bind(platformId, record.externalPostId)
        .first<{
          id: string;
          content: string | null;
          source_url: string | null;
          published_at: string | null;
          group_id: string | null;
          source_author_name: string | null;
          source_author_external_id: string | null;
          source_author_profile_url: string | null;
          author_id: string | null;
          author_link_confirmed: number;
        }>();
      if (!existing) return { sourceRow: entry.sourceRow, status: 'new', record };
      let sameMetrics = true;
      if (record.metrics && Object.values(record.metrics).some((value) => value !== null && value !== undefined)) {
        const observed = normalizeSocialDate(record.observedAt, record.sourceTimezone);
        const previous = await db
          .prepare(
            `SELECT interactions,likes,shares,comments_reported,views FROM social_observations WHERE post_id=? AND ${observed ? 'observed_at=?' : 'observed_at IS NULL'} ORDER BY imported_at DESC LIMIT 1`
          )
          .bind(...(observed ? [existing.id, observed.value] : [existing.id]))
          .first<Record<string, number | null>>();
        const values = Object.entries({
          interactions: record.metrics.interactions,
          likes: record.metrics.likes,
          shares: record.metrics.shares,
          comments_reported: record.metrics.commentsReported,
          views: record.metrics.views
        });
        sameMetrics =
          Boolean(previous) && values.every(([key, value]) => value === null || value === undefined || previous![key] === value);
        if (previous && !sameMetrics)
          return { sourceRow: entry.sourceRow, status: 'conflict', reasonCode: 'METRIC_ORDER_CONFLICT', record };
      }
      const unchanged =
        (!record.content || record.content === existing.content) &&
        (!record.sourceUrl || record.sourceUrl === existing.source_url) &&
        (!record.publishedAt || normalizeSocialDate(record.publishedAt, record.sourceTimezone)?.value === existing.published_at) &&
        (!record.groupId || record.groupId === existing.group_id) &&
        (!record.author?.displayName || record.author.displayName === existing.source_author_name) &&
        (!record.author?.externalId || record.author.externalId === existing.source_author_external_id) &&
        (!record.author?.profileUrl || record.author.profileUrl === existing.source_author_profile_url) &&
        sameMetrics;
      return { sourceRow: entry.sourceRow, status: unchanged ? 'duplicate' : 'update', record };
    }
    const post = await db
      .prepare('SELECT id FROM social_posts WHERE platform_id=? AND external_post_id=?')
      .bind(platformId, record.externalPostId)
      .first<{ id: string }>();
    if (!post) throw new Error('POST_REFERENCE');
    const parent = commentParent(record);
    if (
      parent.externalId &&
      !stagedComments.has(`${record.externalPostId}\u0000${parent.externalId}`) &&
      !(await db
        .prepare('SELECT id FROM social_comments WHERE post_id=? AND external_comment_id=?')
        .bind(post.id, parent.externalId)
        .first())
    )
      throw new Error('PARENT_REFERENCE');
    const existing = await db
      .prepare('SELECT id,content,source_url FROM social_comments WHERE post_id=? AND external_comment_id=?')
      .bind(post.id, record.externalCommentId)
      .first<{ id: string; content: string | null; source_url: string | null }>();
    if (!existing) return { sourceRow: entry.sourceRow, status: 'new', record };
    const unchanged =
      (!record.content || record.content === existing.content) && (!record.sourceUrl || record.sourceUrl === existing.source_url);
    return { sourceRow: entry.sourceRow, status: unchanged ? 'duplicate' : 'update', record };
  } catch (error) {
    return { sourceRow: entry.sourceRow, status: 'error', reasonCode: safeReason(error), record };
  }
}

function resultRow(db: D1Database, batchId: string, review: Review, preview: boolean): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO social_import_rows(id,batch_id,source_row,record_type,status,reason_code,source_ref,normalized_json)
       VALUES (?,?,?,?,?,?,?,?)
       ON CONFLICT(batch_id,source_row) DO UPDATE SET status=excluded.status,reason_code=excluded.reason_code,
       source_ref=excluded.source_ref,normalized_json=excluded.normalized_json
       WHERE social_import_rows.normalized_json IS NOT NULL`
    )
    .bind(
      crypto.randomUUID(),
      batchId,
      review.sourceRow,
      review.record?.type ?? 'post',
      review.status,
      review.reasonCode ?? null,
      review.record ? (review.record.type === 'post' ? review.record.externalPostId : review.record.externalCommentId) : null,
      preview && review.record ? JSON.stringify(review.record) : null
    );
}

async function writeRecord(db: D1Database, platformId: string, batchId: string, review: Review): Promise<Review> {
  if (!review.record || review.status === 'error' || review.status === 'conflict' || review.status === 'duplicate') return review;
  const record = review.record;
  const published = normalizeSocialDate(record.publishedAt, record.sourceTimezone);
  const author = sourceAuthor(record);
  const resolvedAuthor = await authorId(db, platformId, record);
  if (record.type === 'post') {
    const existing = await db
      .prepare('SELECT id,author_id,author_link_confirmed FROM social_posts WHERE platform_id=? AND external_post_id=?')
      .bind(platformId, record.externalPostId)
      .first<{ id: string; author_id: string | null; author_link_confirmed: number }>();
    if (existing?.author_link_confirmed && resolvedAuthor && existing.author_id !== resolvedAuthor)
      return { ...review, status: 'conflict', reasonCode: 'AUTHOR_LINK_CONFLICT' };
    const id = existing?.id ?? crypto.randomUUID();
    const group = await groupId(db, platformId, record);
    const statements: D1PreparedStatement[] = [
      db
        .prepare(
          `INSERT INTO social_posts(id,platform_id,group_id,external_post_id,source_url,content,published_at,published_precision,source_timezone,author_id,source_author_name,source_author_external_id,source_author_profile_url)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(platform_id,external_post_id) DO UPDATE SET
      group_id=CASE WHEN social_posts.group_managed=1 THEN social_posts.group_id ELSE coalesce(excluded.group_id,social_posts.group_id) END,source_url=coalesce(excluded.source_url,social_posts.source_url),content=coalesce(excluded.content,social_posts.content),
      published_at=coalesce(excluded.published_at,social_posts.published_at),published_precision=coalesce(excluded.published_precision,social_posts.published_precision),
      source_timezone=coalesce(excluded.source_timezone,social_posts.source_timezone),author_id=CASE WHEN social_posts.author_link_confirmed=1 THEN social_posts.author_id ELSE coalesce(excluded.author_id,social_posts.author_id) END,
      source_author_name=coalesce(excluded.source_author_name,social_posts.source_author_name),source_author_external_id=coalesce(excluded.source_author_external_id,social_posts.source_author_external_id),
      source_author_profile_url=coalesce(excluded.source_author_profile_url,social_posts.source_author_profile_url),updated_at=unixepoch()`
        )
        .bind(
          id,
          platformId,
          group,
          record.externalPostId,
          record.sourceUrl ?? null,
          record.content ?? null,
          published?.value ?? null,
          published?.precision ?? null,
          record.sourceTimezone,
          resolvedAuthor,
          author?.displayName ?? null,
          author?.externalId ?? null,
          author?.profileUrl ?? null
        )
    ];
    const metrics = record.metrics;
    if (metrics && Object.values(metrics).some((value) => value !== null && value !== undefined)) {
      const observed = normalizeSocialDate(record.observedAt, record.sourceTimezone);
      if (observed?.precision === 'date') return { ...review, status: 'conflict', reasonCode: 'METRIC_ORDER_CONFLICT' };
      statements.push(
        db
          .prepare(
            `INSERT OR IGNORE INTO social_observations(id,post_id,batch_id,source_row,observed_at,observed_trusted,interactions,likes,shares,comments_reported,views)
             SELECT ?,id,?,?,?,?,?,?,?,?,? FROM social_posts WHERE platform_id=? AND external_post_id=?`
          )
          .bind(
            crypto.randomUUID(),
            batchId,
            review.sourceRow,
            observed?.value ?? null,
            Number(Boolean(observed)),
            metrics.interactions ?? null,
            metrics.likes ?? null,
            metrics.shares ?? null,
            metrics.commentsReported ?? null,
            metrics.views ?? null,
            platformId,
            record.externalPostId
          )
      );
    }
    statements.push(resultRow(db, batchId, { ...review, status: review.status === 'new' ? 'created' : 'updated' }, false));
    await db.batch(statements);
  } else {
    const post = await db
      .prepare('SELECT id FROM social_posts WHERE platform_id=? AND external_post_id=?')
      .bind(platformId, record.externalPostId)
      .first<{ id: string }>();
    if (!post) return { ...review, status: 'error', reasonCode: 'POST_REFERENCE' };
    const parent = commentParent(record);
    const parentId = parent.externalId
      ? (
          await db
            .prepare('SELECT id FROM social_comments WHERE post_id=? AND external_comment_id=?')
            .bind(post.id, parent.externalId)
            .first<{ id: string }>()
        )?.id
      : null;
    if (parent.externalId && !parentId) return { ...review, status: 'error', reasonCode: 'PARENT_REFERENCE' };
    const existing = await db
      .prepare('SELECT id,author_id,author_link_confirmed FROM social_comments WHERE post_id=? AND external_comment_id=?')
      .bind(post.id, record.externalCommentId)
      .first<{ id: string; author_id: string | null; author_link_confirmed: number }>();
    if (existing?.author_link_confirmed && resolvedAuthor && existing.author_id !== resolvedAuthor)
      return { ...review, status: 'conflict', reasonCode: 'AUTHOR_LINK_CONFLICT' };
    const statement = db
      .prepare(
        `INSERT INTO social_comments(id,platform_id,post_id,external_comment_id,parent_comment_id,parent_rule,source_url,content,published_at,published_precision,source_timezone,author_id,source_author_name,source_author_external_id,source_author_profile_url)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(post_id,external_comment_id) DO UPDATE SET
      parent_comment_id=coalesce(excluded.parent_comment_id,social_comments.parent_comment_id),parent_rule=coalesce(excluded.parent_rule,social_comments.parent_rule),
      source_url=coalesce(excluded.source_url,social_comments.source_url),content=coalesce(excluded.content,social_comments.content),
      published_at=coalesce(excluded.published_at,social_comments.published_at),published_precision=coalesce(excluded.published_precision,social_comments.published_precision),
      source_timezone=coalesce(excluded.source_timezone,social_comments.source_timezone),author_id=CASE WHEN social_comments.author_link_confirmed=1 THEN social_comments.author_id ELSE coalesce(excluded.author_id,social_comments.author_id) END,
      source_author_name=coalesce(excluded.source_author_name,social_comments.source_author_name),source_author_external_id=coalesce(excluded.source_author_external_id,social_comments.source_author_external_id),
      source_author_profile_url=coalesce(excluded.source_author_profile_url,social_comments.source_author_profile_url),updated_at=unixepoch()`
      )
      .bind(
        existing?.id ?? crypto.randomUUID(),
        platformId,
        post.id,
        record.externalCommentId,
        parentId,
        parent.rule,
        record.sourceUrl ?? null,
        record.content ?? null,
        published?.value ?? null,
        published?.precision ?? null,
        record.sourceTimezone,
        resolvedAuthor,
        author?.displayName ?? null,
        author?.externalId ?? null,
        author?.profileUrl ?? null
      );
    await db.batch([statement, resultRow(db, batchId, { ...review, status: review.status === 'new' ? 'created' : 'updated' }, false)]);
  }
  return { ...review, status: review.status === 'new' ? 'created' : 'updated' };
}

async function batchResult(db: D1Database, batchId: string, completed = false): Promise<object> {
  const rows = (
    await db
      .prepare('SELECT source_row,record_type,status,reason_code,source_ref FROM social_import_rows WHERE batch_id=? ORDER BY source_row')
      .bind(batchId)
      .all()
  ).results;
  const count = (status: string) => rows.filter((row) => row.status === status).length;
  const totals = {
    total: rows.length,
    created: count('created'),
    updated: count('updated'),
    duplicate: count('duplicate'),
    conflict: count('conflict'),
    error: count('error')
  };
  if (!completed) {
    await db
      .prepare(
        `UPDATE social_import_batches SET status='completed',total_rows=?,created_rows=?,updated_rows=?,duplicate_rows=?,conflict_rows=?,error_rows=?,completed_at=unixepoch() WHERE id=? AND status <> 'completed'`
      )
      .bind(totals.total, totals.created, totals.updated, totals.duplicate, totals.conflict, totals.error, batchId)
      .run();
  }
  return { batchId, rows, totals };
}

export async function createPreview(db: D1Database, platformId: string, actorUserId: string, entries: ImportEntry[]): Promise<object> {
  const id = crypto.randomUUID();
  await db
    .prepare(
      "INSERT INTO social_import_batches(id,source,platform_id,actor_user_id,status,total_rows,expires_at) VALUES (?,'csv',?,?,'preview',?,?)"
    )
    .bind(id, platformId, actorUserId, entries.length, Math.floor(Date.now() / 1000) + 3600)
    .run();
  const reviews: Review[] = [];
  const stagedComments = new Set(
    entries.flatMap(({ record }) => {
      const parsed = socialRecordSchema.safeParse(record);
      return parsed.success && parsed.data.type === 'comment'
        ? [`${parsed.data.externalPostId}\u0000${parsed.data.externalCommentId}`]
        : [];
    })
  );
  for (const entry of entries) {
    const review = await reviewEntry(db, platformId, entry, stagedComments);
    await resultRow(db, id, review, true).run();
    reviews.push(review);
  }
  return { batchId: id, rows: reviews.map(({ sourceRow, status, reasonCode }) => ({ sourceRow, status, reasonCode })) };
}

export async function confirmPreview(db: D1Database, batchId: string, actorUserId: string): Promise<object | null> {
  const batch = await db
    .prepare("SELECT platform_id,status,expires_at,actor_user_id FROM social_import_batches WHERE id=? AND source='csv'")
    .bind(batchId)
    .first<{ platform_id: string; status: string; expires_at: number | null; actor_user_id: string }>();
  if (!batch || batch.actor_user_id !== actorUserId) return null;
  if (batch.status === 'completed') return batchResult(db, batchId, true);
  if (batch.status !== 'preview' || !batch.expires_at || batch.expires_at < Date.now() / 1000) throw new Error('PREVIEW_EXPIRED');
  const rows = (
    await db
      .prepare('SELECT source_row,normalized_json FROM social_import_rows WHERE batch_id=? ORDER BY source_row')
      .bind(batchId)
      .all<{ source_row: number; normalized_json: string | null }>()
  ).results;
  const pending = new Map(rows.filter((row) => row.normalized_json).map((row) => [row.source_row, row]));
  const ordered: typeof rows = [];
  while (pending.size) {
    let progressed = false;
    for (const row of pending.values()) {
      const record = socialRecordSchema.safeParse(JSON.parse(row.normalized_json!));
      if (!record.success) {
        ordered.push(row);
        pending.delete(row.source_row);
        progressed = true;
        continue;
      }
      const parent = record.data.type === 'comment' ? commentParent(record.data).externalId : null;
      const parentPending =
        parent &&
        [...pending.values()].some((other) => {
          const value = socialRecordSchema.safeParse(JSON.parse(other.normalized_json!));
          return (
            value.success &&
            value.data.type === 'comment' &&
            value.data.externalPostId === record.data.externalPostId &&
            value.data.externalCommentId === parent
          );
        });
      if (parentPending) continue;
      ordered.push(row);
      pending.delete(row.source_row);
      progressed = true;
    }
    if (!progressed) {
      for (const row of pending.values()) ordered.push(row);
      break;
    }
  }
  for (const row of ordered) {
    if (!row.normalized_json) continue;
    const review = await reviewEntry(db, batch.platform_id, { sourceRow: row.source_row, record: JSON.parse(row.normalized_json) });
    const written = await writeRecord(db, batch.platform_id, batchId, review);
    if (written.status !== 'created' && written.status !== 'updated') await resultRow(db, batchId, written, false).run();
  }
  return batchResult(db, batchId);
}

export async function importDesktopBatch(
  db: D1Database,
  connectionId: string,
  platformId: string,
  clientBatchId: string,
  entries: ImportEntry[]
): Promise<{ status: number; data: object }> {
  const encoded = new TextEncoder().encode(JSON.stringify(entries));
  const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', encoded)), (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('');
  const existing = await db
    .prepare('SELECT id,payload_hash,status FROM social_import_batches WHERE connection_id=? AND client_batch_id=?')
    .bind(connectionId, clientBatchId)
    .first<{ id: string; payload_hash: string; status: string }>();
  if (existing && existing.payload_hash !== digest) return { status: 409, data: { code: 'BATCH_CONFLICT' } };
  if (existing?.status === 'completed') return { status: 200, data: await batchResult(db, existing.id, true) };
  const id = existing?.id ?? crypto.randomUUID();
  if (!existing) {
    try {
      await db
        .prepare(
          "INSERT INTO social_import_batches(id,source,platform_id,connection_id,client_batch_id,payload_hash,status,total_rows) VALUES (?,'electron',?,?,?,?,'processing',?)"
        )
        .bind(id, platformId, connectionId, clientBatchId, digest, entries.length)
        .run();
    } catch (error) {
      if (String(error).includes('UNIQUE')) return importDesktopBatch(db, connectionId, platformId, clientBatchId, entries);
      throw error;
    }
  }
  const doneRows = new Set(
    (await db.prepare('SELECT source_row FROM social_import_rows WHERE batch_id=?').bind(id).all<{ source_row: number }>()).results.map(
      (row) => row.source_row
    )
  );
  for (const entry of entries) {
    if (doneRows.has(entry.sourceRow)) continue;
    const review = await reviewEntry(db, platformId, entry);
    const written = await writeRecord(db, platformId, id, review);
    if (written.status !== 'created' && written.status !== 'updated') await resultRow(db, id, written, false).run();
  }
  return { status: 200, data: await batchResult(db, id) };
}
