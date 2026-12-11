import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { app } from '../api/src/index.ts';
import { hashPassword } from '../api/src/lib/password.ts';
import { createServices } from '../api/src/services.ts';
import { AppError } from '../api/src/lib/errors.ts';

// Execute real SQL while adapting the small D1 interface used by these routes.
// Worker runtime/service bindings are checked separately by Wrangler/OpenNext.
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
        const result = statements.map((statement) => statement.execute());
        db.exec('COMMIT');
        return result;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }
  };
}
async function fixture() {
  const db = new DatabaseSync(':memory:');
  // Keep SQLite's current time aligned with Date.now() when a test freezes the clock.
  db.function('unixepoch', () => Math.floor(Date.now() / 1000));
  db.exec(readFileSync(new URL('../api/migrations/0001_initial.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../api/migrations/0002_auth_accounts.sql', import.meta.url), 'utf8'));
  const password = 'integration-password';
  const hash = await hashPassword(password);
  db.prepare('INSERT INTO users(id,email,name,password_hash,role) VALUES (?,?,?,?,?)').run(
    'admin',
    'admin@test.local',
    'Admin',
    hash,
    'super_admin'
  );
  db.prepare('INSERT INTO users(id,email,name,password_hash,role) VALUES (?,?,?,?,?)').run(
    'manager',
    'manager@test.local',
    'Manager',
    hash,
    'branch_manager'
  );
  const env = {
    DB: d1(db),
    JWT_SECRET: 'integration-only-secret-with-more-than-32-characters',
    APP_ENV: 'development',
    WEB_ORIGIN: 'http://localhost:3000'
  };
  const request = (path, { method = 'GET', body, cookie, origin = env.WEB_ORIGIN } = {}) => {
    const headers = new Headers({ origin });
    if (body !== undefined) headers.set('content-type', 'application/json');
    if (cookie) headers.set('cookie', cookie);
    return app.request(
      `http://api.local/api/v1${path}`,
      { method, headers, body: body === undefined ? undefined : JSON.stringify(body) },
      env
    );
  };
  async function login(email = 'admin@test.local') {
    const response = await request('/auth/login', { method: 'POST', body: { email, password } });
    assert.equal(response.status, 200);
    const setCookie = response.headers.get('set-cookie');
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Lax/);
    return setCookie.split(';')[0];
  }
  return {
    db,
    env,
    request,
    login,
    services: createServices(env.DB, env.JWT_SECRET)
  };
}

const hasCode = (code) => (error) => error instanceof AppError && error.code === code;

test('API: invalid credentials and unauthenticated requests fail; logout revokes JWT', async () => {
  const { db, request, login } = await fixture();
  try {
    assert.equal((await request('/auth/me')).status, 401);
    assert.equal((await request('/dashboard')).status, 404);
    assert.equal((await request('/auth/login', { method: 'POST', body: { email: 'admin@test.local', password: 'wrong' } })).status, 401);
    const cookie = await login();
    const me = await request('/auth/me', { cookie });
    assert.equal((await me.json()).data.role, 'super_admin');
    assert.equal((await request('/auth/logout', { method: 'POST', cookie })).status, 200);
    assert.equal((await request('/auth/me', { cookie })).status, 401);
  } finally {
    db.close();
  }
});

test('API: validates input and origin, rejects oversized bodies and throttles logins', async () => {
  const { db, request, login } = await fixture();
  try {
    assert.equal((await request('/auth/login', { method: 'POST', body: { email: 'bad' } })).status, 400);
    assert.equal((await request('/auth/login', { method: 'POST', body: {}, origin: 'https://other.example' })).status, 403);
    const cookie = await login();
    assert.equal((await request('/users', { method: 'POST', cookie, body: { name: 'x'.repeat(70000) } })).status, 413);
    const response = await request('/students', { cookie });
    assert.equal(response.status, 404);
    assert.ok((await response.json()).error.requestId);
    for (let i = 0; i < 10; i++)
      assert.equal(
        (await request('/auth/login', { method: 'POST', body: { email: 'unknown@test.local', password: 'wrong' } })).status,
        401
      );
    assert.equal((await request('/auth/login', { method: 'POST', body: { email: 'unknown@test.local', password: 'wrong' } })).status, 429);
  } finally {
    db.close();
  }
});

test('Auth service: validates JWT and database session state, with revocation limited to its owner', async () => {
  const { db, services } = await fixture();
  try {
    const login = await services.auth.login({ email: 'manager@test.local', password: 'integration-password' });
    const session = await services.auth.authenticate(login.token);
    assert.equal(session.user.role, 'branch_manager');
    await services.auth.logout(session.sessionId, 'admin');
    assert.equal((await services.auth.authenticate(login.token)).user.id, 'manager');
    await assert.rejects(services.auth.authenticate('invalid.token.value'), hasCode('INVALID_SESSION'));
    db.prepare("UPDATE users SET active=0 WHERE id='manager'").run();
    await assert.rejects(services.auth.authenticate(login.token), hasCode('SESSION_REVOKED'));
    db.prepare("UPDATE users SET active=1 WHERE id='manager'").run();
    db.prepare('UPDATE sessions SET expires_at=0 WHERE id=?').run(session.sessionId);
    await assert.rejects(services.auth.authenticate(login.token), hasCode('SESSION_REVOKED'));
  } finally {
    db.close();
  }
});

test('API: user management is super-admin only, guards self-changes and returns temp passwords once', async () => {
  const { db, request, login } = await fixture();
  try {
    const manager = await login('manager@test.local');
    assert.equal((await request('/users', { cookie: manager })).status, 403);
    assert.equal(
      (await request('/users', { cookie: manager, method: 'POST', body: { email: 'x@test.local', name: 'X', role: 'super_admin' } }))
        .status,
      403
    );

    const admin = await login();
    const body = { email: 'New@Test.local', name: 'New Admin', role: 'super_admin' };
    const created = await request('/users', { cookie: admin, method: 'POST', body });
    assert.equal(created.status, 201);
    const { user, temporaryPassword } = (await created.json()).data;
    assert.equal(user.email, 'new@test.local');
    assert.equal(user.role, 'super_admin');
    assert.equal(user.must_change_password, 1);
    assert.ok(temporaryPassword.length >= 16);
    const listing = await request('/users', { cookie: admin });
    assert.equal(listing.status, 200);
    const accounts = (await listing.json()).data;
    assert.ok(accounts.some((account) => account.id === user.id));
    assert.equal(JSON.stringify(accounts).includes('password_hash'), false);
    assert.equal(JSON.stringify(accounts).includes(temporaryPassword), false);
    assert.equal((await request('/users', { cookie: admin, method: 'POST', body })).status, 409);

    // Even an administrator cannot manage accounts until they replace their temporary password.
    const loginResponse = await request('/auth/login', { method: 'POST', body: { email: 'new@test.local', password: temporaryPassword } });
    assert.equal(loginResponse.status, 200);
    const cookie = loginResponse.headers.get('set-cookie').split(';')[0];
    assert.equal((await (await request('/auth/me', { cookie })).json()).data.mustChangePassword, true);
    assert.equal((await request('/users', { cookie })).status, 403);
    assert.equal(
      (
        await request('/auth/change-password', {
          method: 'POST',
          cookie,
          body: { currentPassword: 'wrong-password-123', newPassword: 'a-new-long-password' }
        })
      ).status,
      400
    );
    assert.equal(
      (
        await request('/auth/change-password', {
          method: 'POST',
          cookie,
          body: { currentPassword: temporaryPassword, newPassword: 'short' }
        })
      ).status,
      400
    );
    assert.equal(
      (
        await request('/auth/change-password', {
          method: 'POST',
          cookie,
          body: { currentPassword: temporaryPassword, newPassword: 'a-new-long-password' }
        })
      ).status,
      200
    );
    assert.equal((await request('/users', { cookie })).status, 200);
    assert.equal(
      (await request('/auth/login', { method: 'POST', body: { email: 'new@test.local', password: temporaryPassword } })).status,
      401
    );

    // Admin cannot modify themself; reset kills sessions and forces another change.
    assert.equal((await request('/users/admin/reset-password', { cookie: admin, method: 'POST' })).status, 403);
    assert.equal(
      (
        await request('/users/admin', {
          cookie: admin,
          method: 'PATCH',
          body: { name: 'A', role: 'branch_manager', active: true }
        })
      ).status,
      403
    );
    assert.equal((await request('/users/missing/reset-password', { cookie: admin, method: 'POST' })).status, 404);
    assert.equal((await request(`/users/${user.id}/revoke-sessions`, { cookie: admin, method: 'POST' })).status, 200);
    assert.equal((await request('/auth/me', { cookie })).status, 401);
    const reset = (await (await request(`/users/${user.id}/reset-password`, { cookie: admin, method: 'POST' })).json()).data;
    assert.equal(reset.user.must_change_password, 1);

    // Deactivation revokes access immediately and blocks login.
    const again = await request('/auth/login', { method: 'POST', body: { email: 'new@test.local', password: reset.temporaryPassword } });
    const cookie2 = again.headers.get('set-cookie').split(';')[0];
    const patch = await request(`/users/${user.id}`, {
      cookie: admin,
      method: 'PATCH',
      body: { name: 'New Manager', role: 'branch_manager', active: false }
    });
    assert.equal(patch.status, 200);
    assert.equal((await request('/auth/me', { cookie: cookie2 })).status, 401);
    assert.equal(
      (await request('/auth/login', { method: 'POST', body: { email: 'new@test.local', password: reset.temporaryPassword } })).status,
      401
    );
    assert.deepEqual(
      db
        .prepare("SELECT action FROM audit_logs WHERE entity_type='user' ORDER BY rowid")
        .all()
        .map((r) => r.action),
      ['create', 'change_password', 'revoke_sessions', 'reset_password', 'update']
    );
  } finally {
    db.close();
  }
});

test('API: changing password signs out other sessions but keeps the current one', async () => {
  const { db, request, login } = await fixture();
  try {
    const first = await login('manager@test.local');
    const second = await login('manager@test.local');
    const response = await request('/auth/change-password', {
      method: 'POST',
      cookie: first,
      body: { currentPassword: 'integration-password', newPassword: 'another-long-password' }
    });
    assert.equal(response.status, 200);
    assert.equal((await request('/auth/me', { cookie: first })).status, 200);
    assert.equal((await request('/auth/me', { cookie: second })).status, 401);
  } finally {
    db.close();
  }
});
