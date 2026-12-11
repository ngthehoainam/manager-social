import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from '../api/src/lib/password.ts';
test('passwords use unique salts, accept the correct password and reject wrong passwords', async () => {
  const a = await hashPassword('local-test-password');
  const b = await hashPassword('local-test-password');
  assert.notEqual(a, b);
  assert.equal(await verifyPassword('local-test-password', a), true);
  assert.equal(await verifyPassword('incorrect', a), false);
  assert.equal(await verifyPassword('incorrect', 'malformed'), false);
});
