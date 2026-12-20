import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { app } from '../api/src/index.ts';
import { hashPassword } from '../api/src/lib/password.ts';
import { parseSocialCsv } from '../packages/shared/src/social-csv.ts';

function d1(db) {
  function prepare(sql, values = []) {
    return {
      bind: (...params) => prepare(sql, params),
      first: async () => db.prepare(sql).get(...values) ?? null,
      all: async () => ({ results: db.prepare(sql).all(...values), success: true }),
      run: async () => ({ meta: db.prepare(sql).run(...values), success: true }),
      execute: () => {
        const statement = db.prepare(sql);
        return statement.columns().length
          ? { results: statement.all(...values), success: true }
          : { results: [], meta: statement.run(...values), success: true };
      }
    };
  }
  return {
    prepare,
    batch: async (statements) => {
      db.exec('BEGIN');
      try {
        const results = statements.map((statement) => statement.execute());
        db.exec('COMMIT');
        return results;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }
  };
}

async function fixture() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  for (const file of ['0001_initial.sql', '0002_auth_accounts.sql', '0003_social.sql', '0004_social_classification.sql'])
    db.exec(readFileSync(new URL(`../api/migrations/${file}`, import.meta.url), 'utf8'));
  const password = await hashPassword('integration-password');
  db.prepare('INSERT INTO users(id,email,name,password_hash,role) VALUES (?,?,?,?,?)').run(
    'admin',
    'admin@test.local',
    'Admin',
    password,
    'super_admin'
  );
  db.prepare('INSERT INTO users(id,email,name,password_hash,role) VALUES (?,?,?,?,?)').run(
    'manager',
    'manager@test.local',
    'Manager',
    password,
    'branch_manager'
  );
  const env = {
    DB: d1(db),
    JWT_SECRET: 'integration-only-secret-with-more-than-32-characters',
    SOCIAL_SECRET_KEY: 'a'.repeat(64),
    APP_ENV: 'development',
    WEB_ORIGIN: 'http://localhost:3000'
  };
  async function request(path, { method = 'GET', body, cookie, token, origin } = {}) {
    const headers = new Headers();
    if (origin !== null) headers.set('Origin', origin ?? env.WEB_ORIGIN);
    if (body !== undefined) headers.set('Content-Type', 'application/json');
    if (cookie) headers.set('Cookie', cookie);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return app.request(
      `http://api.local/api/v1${path}`,
      { method, headers, body: body === undefined ? undefined : JSON.stringify(body) },
      env
    );
  }
  async function login(email = 'admin@test.local') {
    const response = await request('/auth/login', { method: 'POST', body: { email, password: 'integration-password' } });
    assert.equal(response.status, 200);
    return response.headers.get('set-cookie').split(';')[0];
  }
  return { db, request, login };
}

test('social settings protect credentials and desktop grants enforce scope and revocation', async () => {
  const { db, request, login } = await fixture();
  try {
    const admin = await login();
    const manager = await login('manager@test.local');
    assert.equal((await request('/social/platforms', { cookie: manager })).status, 403);
    assert.equal((await request('/social/platforms')).status, 401);
    assert.equal(
      (await request('/social/platforms', { method: 'POST', cookie: admin, origin: null, body: { code: 'test', name: 'Test' } })).status,
      403
    );
    assert.equal(
      (await request('/social/platforms', { method: 'POST', cookie: admin, body: { code: 'test', name: 'x'.repeat(65536) } })).status,
      413
    );
    const platform = (
      await (await request('/social/platforms', { method: 'POST', cookie: admin, body: { code: 'facebook', name: 'Facebook' } })).json()
    ).data;
    const unsupported = (
      await (await request('/social/platforms', { method: 'POST', cookie: admin, body: { code: 'other', name: 'Other' } })).json()
    ).data;
    assert.equal(
      (
        await request('/social/connections', {
          method: 'POST',
          cookie: admin,
          body: {
            platformId: unsupported.id,
            connectorType: 'fixture',
            displayName: 'Unsupported',
            sourceBaseUrl: 'http://127.0.0.1:9898',
            allowedScopes: ['posts:read'],
            secret: 'secret'
          }
        })
      ).status,
      400
    );
    const connResponse = await request('/social/connections', {
      method: 'POST',
      cookie: admin,
      body: {
        platformId: platform.id,
        connectorType: 'fixture',
        displayName: 'Fixture',
        sourceBaseUrl: 'http://127.0.0.1:9898',
        allowedScopes: ['posts:read'],
        secret: 'fixture-secret'
      }
    });
    assert.equal(connResponse.status, 201);
    const connection = (await connResponse.json()).data;
    assert.equal(JSON.stringify(connection).includes('fixture-secret'), false);
    assert.equal(
      JSON.stringify((await (await request('/social/connections', { cookie: admin })).json()).data).includes('fixture-secret'),
      false
    );
    assert.equal(
      db
        .prepare('SELECT encrypted_secret FROM social_connections WHERE id=?')
        .get(connection.id)
        .encrypted_secret.includes('fixture-secret'),
      false
    );
    const updatedConnection = await request(`/social/connections/${connection.id}`, {
      method: 'PATCH',
      cookie: admin,
      body: { displayName: 'Updated fixture', active: false }
    });
    assert.equal(updatedConnection.status, 200);
    assert.equal((await updatedConnection.json()).data.active, false);
    assert.equal(
      (
        await request('/social/desktop-grants', {
          method: 'POST',
          cookie: admin,
          body: { connectionId: connection.id, scopes: ['source:read'], expiresAt: Math.floor(Date.now() / 1000) + 3600 }
        })
      ).status,
      403
    );
    assert.equal(
      (
        await request(`/social/connections/${connection.id}`, {
          method: 'PATCH',
          cookie: admin,
          body: { active: true }
        })
      ).status,
      200
    );
    const grant = (
      await (
        await request('/social/desktop-grants', {
          method: 'POST',
          cookie: admin,
          body: { connectionId: connection.id, scopes: ['source:read'], expiresAt: Math.floor(Date.now() / 1000) + 3600 }
        })
      ).json()
    ).data;
    assert.equal((await request(`/desktop/connections/${connection.id}/access`, { method: 'POST', origin: null })).status, 401);
    const access = await request(`/desktop/connections/${connection.id}/access`, { method: 'POST', token: grant.token, origin: null });
    assert.equal(access.status, 200);
    assert.equal((await access.json()).data.secret, 'fixture-secret');
    assert.equal(
      (
        await request('/desktop/import-batches', {
          method: 'POST',
          token: grant.token,
          origin: null,
          body: { clientBatchId: 'one', entries: [] }
        })
      ).status,
      403
    );
    assert.equal((await request(`/social/desktop-grants/${grant.id}/revoke`, { method: 'POST', cookie: admin })).status, 200);
    assert.equal(
      (await request(`/desktop/connections/${connection.id}/access`, { method: 'POST', token: grant.token, origin: null })).status,
      403
    );
  } finally {
    db.close();
  }
});

test('groups and categories classify authors and posts without changing access', async () => {
  const { db, request, login } = await fixture();
  try {
    const admin = await login();
    const manager = await login('manager@test.local');
    db.exec("INSERT INTO social_platforms(id,code,name) VALUES ('facebook','facebook','Facebook'),('other','other','Other')");
    db.exec("INSERT INTO social_authors(id,platform_id,display_name) VALUES ('author','facebook','Author')");
    db.exec("INSERT INTO social_posts(id,platform_id,external_post_id,author_id) VALUES ('post','facebook','post','author')");
    const createGroup = await request('/social/groups', {
      cookie: admin,
      method: 'POST',
      body: { platformId: 'facebook', externalId: '00123', name: 'Group' }
    });
    assert.equal(createGroup.status, 201);
    const group = (await createGroup.json()).data;
    assert.equal(group.external_id, '00123');
    assert.equal(
      (await request('/social/groups?platformId=facebook', { cookie: admin }).then((response) => response.json())).data.length,
      1
    );
    assert.equal((await request('/social/groups?platformId=other', { cookie: admin }).then((response) => response.json())).data.length, 0);
    assert.equal(
      (
        await request('/social/groups', {
          cookie: admin,
          method: 'POST',
          body: { platformId: 'facebook', name: '   ' }
        })
      ).status,
      400
    );
    assert.equal(
      (
        await request(`/social/groups/${group.id}`, {
          cookie: admin,
          method: 'PATCH',
          body: { name: 'Renamed' }
        })
      ).status,
      200
    );
    assert.equal((await request('/social/groups', { cookie: manager })).status, 403);
    assert.equal(
      (
        await request('/social/groups', {
          cookie: admin,
          method: 'POST',
          body: { platformId: 'facebook', externalId: '00123', name: 'Another' }
        })
      ).status,
      409
    );
    const createCategory = await request('/social/categories', { cookie: admin, method: 'POST', body: { name: '  News  ' } });
    assert.equal(createCategory.status, 201);
    const category = (await createCategory.json()).data;
    assert.equal(category.name, 'News');
    assert.equal(
      (
        await request('/social/categories', {
          cookie: admin,
          method: 'POST',
          body: { name: ' News ' }
        })
      ).status,
      409
    );
    assert.equal(
      (
        await request('/social/authors/author', {
          cookie: admin,
          method: 'PATCH',
          body: { groupId: 'missing' }
        })
      ).status,
      400
    );
    assert.equal(
      (
        await request('/social/posts/post', {
          cookie: admin,
          method: 'PATCH',
          body: { categoryId: category.id, category: 'News' }
        })
      ).status,
      400
    );
    assert.equal(
      (await request('/social/posts/post', { cookie: admin, method: 'PATCH', body: { groupId: group.id, categoryId: category.id } }))
        .status,
      200
    );
    assert.equal(
      (
        await request(`/social/categories/${category.id}`, {
          cookie: admin,
          method: 'PATCH',
          body: { name: 'Updates' }
        })
      ).status,
      200
    );
    const updatedPost = await request('/social/posts/post', { cookie: admin }).then((response) => response.json());
    assert.equal(updatedPost.data.post.category, 'Updates');
    assert.equal(
      (await request('/social/authors/author', { cookie: admin, method: 'PATCH', body: { groupId: group.id, categoryId: category.id } }))
        .status,
      200
    );
    assert.equal(
      (await request(`/social/posts?groupId=${group.id}&categoryId=${category.id}`, { cookie: admin }).then((response) => response.json()))
        .data.total,
      1
    );
    assert.equal(
      (
        await request(`/social/authors?groupId=${group.id}&categoryId=${category.id}`, { cookie: admin }).then((response) =>
          response.json()
        )
      ).data.total,
      1
    );
    assert.equal((await request(`/social/groups/${group.id}/delete`, { cookie: admin, method: 'POST' })).status, 409);
    assert.equal((await request(`/social/categories/${category.id}/delete`, { cookie: admin, method: 'POST' })).status, 409);
    assert.equal(
      (await request('/social/posts/post', { cookie: admin, method: 'PATCH', body: { groupId: null, categoryId: null } })).status,
      200
    );
    assert.equal(
      (await request('/social/authors/author', { cookie: admin, method: 'PATCH', body: { groupId: null, categoryId: null } })).status,
      200
    );
    assert.equal((await request(`/social/groups/${group.id}/delete`, { cookie: admin, method: 'POST' })).status, 200);
    assert.equal((await request(`/social/categories/${category.id}/delete`, { cookie: admin, method: 'POST' })).status, 200);
  } finally {
    db.close();
  }
});

test('CSV keeps a renamed selected group and desktop matches its source ID', async () => {
  const { db, request, login } = await fixture();
  try {
    const admin = await login();
    db.exec("INSERT INTO social_platforms(id,code,name) VALUES ('facebook','facebook','Facebook')");
    const created = await request('/social/groups', {
      cookie: admin,
      method: 'POST',
      body: { platformId: 'facebook', externalId: '0007', name: 'Original' }
    });
    const group = (await created.json()).data;
    await request(`/social/groups/${group.id}`, { cookie: admin, method: 'PATCH', body: { name: 'Renamed' } });
    const csv = parseSocialCsv('ID,Nội dung,Ngày đăng\npost-1,Text,15/10/2026\n', 'Asia/Bangkok', group.id);
    const imported = await request('/social/import-direct', {
      cookie: admin,
      method: 'POST',
      body: { platformId: 'facebook', importType: 'post', entries: csv.entries }
    });
    assert.equal(imported.status, 201);
    const posts = (await request('/social/posts', { cookie: admin }).then((response) => response.json())).data.items;
    assert.equal(posts[0].group_id, group.id);
    assert.equal(posts[0].group_name, 'Renamed');
    assert.equal(db.prepare("SELECT count(*) AS n FROM social_groups WHERE platform_id='facebook'").get().n, 1);
  } finally {
    db.close();
  }
});

test('CSV preview and Electron import share post identity, retain follow state, and link authors', async () => {
  const { db, request, login } = await fixture();
  try {
    const admin = await login();
    const platform = (
      await (await request('/social/platforms', { method: 'POST', cookie: admin, body: { code: 'facebook', name: 'Facebook' } })).json()
    ).data;
    const post = {
      type: 'post',
      externalPostId: '900719925474099312345',
      content: 'A',
      publishedAt: '15/10/2026',
      sourceTimezone: 'Asia/Bangkok',
      observedAt: '2026-10-15T10:00:00+07:00',
      metrics: { commentsReported: 2 },
      author: { displayName: 'Author', externalId: 'author-1', identityNamespace: 'facebook-user' }
    };
    const preview = await request('/social/import-previews', {
      method: 'POST',
      cookie: admin,
      body: { platformId: platform.id, entries: [{ sourceRow: 3, record: post }] }
    });
    assert.equal(preview.status, 201);
    const previewData = (await preview.json()).data;
    assert.equal(previewData.rows[0].status, 'new');
    const confirmed = await request(`/social/import-previews/${previewData.batchId}/confirm`, { method: 'POST', cookie: admin });
    assert.equal(confirmed.status, 200);
    assert.equal((await confirmed.json()).data.totals.created, 1);
    const listed = (await (await request('/social/posts', { cookie: admin })).json()).data.items;
    assert.equal(listed.length, 1);
    assert.equal(listed[0].published_precision, 'date');
    assert.equal(listed[0].comments_reported, 2);
    assert.ok(listed[0].author_id);
    assert.equal(
      (await request(`/social/posts/${listed[0].id}`, { method: 'PATCH', cookie: admin, body: { isFollow: true, notes: 'Track' } })).status,
      200
    );
    const manualGroup = (
      await (
        await request('/social/groups', {
          method: 'POST',
          cookie: admin,
          body: { platformId: platform.id, name: 'Manual group', externalId: 'manual' }
        })
      ).json()
    ).data;
    assert.equal(
      (
        await request(`/social/posts/${listed[0].id}`, {
          method: 'PATCH',
          cookie: admin,
          body: { groupId: manualGroup.id, category: '  Saved category  ' }
        })
      ).status,
      200
    );
    const connection = (
      await (
        await request('/social/connections', {
          method: 'POST',
          cookie: admin,
          body: {
            platformId: platform.id,
            connectorType: 'fixture',
            displayName: 'Fixture',
            sourceBaseUrl: 'http://127.0.0.1:9898',
            allowedScopes: ['posts:read', 'comments:read'],
            secret: 'secret'
          }
        })
      ).json()
    ).data;
    const grant = (
      await (
        await request('/social/desktop-grants', {
          method: 'POST',
          cookie: admin,
          body: { connectionId: connection.id, scopes: ['import:write'], expiresAt: Math.floor(Date.now() / 1000) + 3600 }
        })
      ).json()
    ).data;
    const updated = {
      ...post,
      groupExternalId: 'source-group',
      groupName: 'Source group',
      content: 'B',
      observedAt: '2026-10-16T10:00:00+07:00',
      metrics: { commentsReported: 4 }
    };
    const body = { clientBatchId: 'sync-1', entries: [{ sourceRow: 1, record: updated }] };
    const imported = await request('/desktop/import-batches', { method: 'POST', token: grant.token, origin: null, body });
    assert.equal(imported.status, 200);
    const importResult = (await imported.json()).data;
    assert.equal(importResult.totals.updated, 1);
    db.prepare('UPDATE social_import_batches SET completed_at=1 WHERE id=?').run(importResult.batchId);
    const retry = await request('/desktop/import-batches', { method: 'POST', token: grant.token, origin: null, body });
    assert.equal(retry.status, 200);
    assert.deepEqual((await retry.json()).data, importResult);
    assert.equal(db.prepare('SELECT completed_at FROM social_import_batches WHERE id=?').get(importResult.batchId).completed_at, 1);
    assert.equal(
      (
        await request('/desktop/import-batches', {
          method: 'POST',
          token: grant.token,
          origin: null,
          body: { ...body, entries: [{ sourceRow: 1, record: post }] }
        })
      ).status,
      409
    );
    const result = (await (await request('/social/posts?follow=true', { cookie: admin })).json()).data.items;
    assert.equal(result.length, 1);
    assert.equal(result[0].content, 'B');
    assert.equal(result[0].comments_reported, 4);
    assert.equal(result[0].notes, 'Track');
    assert.equal(result[0].group_id, manualGroup.id);
    assert.equal(result[0].category, 'Saved category');
    assert.equal(db.prepare('SELECT count(*) AS n FROM social_posts').get().n, 1);
    assert.equal(db.prepare('SELECT count(*) AS n FROM social_observations').get().n, 2);

    const comments = parseSocialCsv(
      'ID bình luận,ID bài viết,Nội dung\nc1,900719925474099312345,Bình luận mẫu\nc2,missing,Bài chưa có\n',
      'Asia/Bangkok'
    );
    const commentPreview = await request('/social/import-previews', {
      method: 'POST',
      cookie: admin,
      body: { platformId: platform.id, entries: comments.entries }
    });
    assert.equal(commentPreview.status, 201);
    const { batchId } = (await commentPreview.json()).data;
    const commentImport = await request(`/social/import-previews/${batchId}/confirm`, { method: 'POST', cookie: admin });
    assert.equal(commentImport.status, 200);
    assert.deepEqual((await commentImport.json()).data.totals, {
      total: 2,
      created: 1,
      updated: 0,
      duplicate: 0,
      conflict: 0,
      error: 1
    });
    const history = await request(`/social/import-batches/${batchId}`, { cookie: admin });
    assert.equal(history.status, 200);
    assert.deepEqual(
      (await history.json()).data.rows.map((row) => [row.source_row, row.status, row.reason_code]),
      [
        [2, 'created', null],
        [3, 'error', 'POST_REFERENCE']
      ]
    );
  } finally {
    db.close();
  }
});
