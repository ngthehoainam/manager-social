import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  groupIdentity,
  normalizeCount,
  normalizeSocialDate,
  normalizeSocialId,
  socialRecordSchema
} from '../packages/shared/src/social.ts';

test('social source IDs stay as strings and groups belong to their platform', () => {
  assert.equal(normalizeSocialId('900719925474099312345'), '900719925474099312345');
  assert.throws(() => normalizeSocialId(Number.MAX_SAFE_INTEGER + 1));
  assert.notEqual(groupIdentity('facebook', 'group-1'), groupIdentity('other', 'group-1'));
  assert.equal(
    socialRecordSchema.parse({ type: 'post', externalPostId: '000123', sourceTimezone: 'Asia/Bangkok' }).externalPostId,
    '000123'
  );
});

test('social dates retain day precision and normalize local or offset timestamps', () => {
  assert.deepEqual(normalizeSocialDate('15/10/2026', 'Asia/Bangkok'), {
    value: '2026-10-15',
    precision: 'date',
    timezone: 'Asia/Bangkok'
  });
  assert.equal(normalizeSocialDate('15/10/2026 10:30', 'Asia/Bangkok').value, '2026-10-15T03:30:00.000Z');
  assert.equal(normalizeSocialDate('2026-10-15T10:30:00+07:00', 'Asia/Bangkok').value, '2026-10-15T03:30:00.000Z');
  assert.throws(() => normalizeSocialDate('31/02/2026', 'Asia/Bangkok'));
  assert.throws(() => normalizeSocialDate('15/10/2026', 'not-a-timezone'));
});

test('missing counters differ from zero', () => {
  assert.equal(normalizeCount(''), null);
  assert.equal(normalizeCount(null), null);
  assert.equal(normalizeCount('0'), 0);
  assert.equal(normalizeCount('1.234'), 1234);
  assert.throws(() => normalizeCount('-1'));
});
