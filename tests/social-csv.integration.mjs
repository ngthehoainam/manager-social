import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSocialCsv } from '../packages/shared/src/social-csv.ts';

test('CSV accepts line 3 headers, quoted newlines and commas, and ignores private columns', () => {
  const csv =
    '\uFEFF,,,,\n,,,,\nSTT,ID,Link,Nội dung,Lượt tương tác,Lượt bình luận,Ngày đăng,Chủ sở hữu,Sđt chủ sở hữu,Địa chỉ IP\n1,900719925474099312345,https://facebook.com/p/1,"Hello, ""friend""\nNew line",0,,15/10/2026,Same Name,0123456789,127.0.0.1\n';
  const parsed = parseSocialCsv(csv, 'Asia/Bangkok');
  assert.equal(parsed.type, 'post');
  assert.equal(parsed.headerRow, 3);
  assert.equal(parsed.entries[0].sourceRow, 4);
  assert.equal(parsed.entries[0].record.externalPostId, '900719925474099312345');
  assert.equal(parsed.entries[0].record.content, 'Hello, "friend"\nNew line');
  assert.equal(parsed.entries[0].record.metrics.interactions, 0);
  assert.equal(parsed.entries[0].record.metrics.commentsReported, null);
  assert.equal(JSON.stringify(parsed).includes('0123456789'), false);
  assert.equal(JSON.stringify(parsed).includes('127.0.0.1'), false);
});

test('CSV recognizes comment headers on line 1 and reports bad row numbers', () => {
  const csv =
    'ID bình luận,ID bài viết,Nội dung,Tác giả,Link tác giả,ID bình luận cha\nc1,p1,"A comment",Author,https://facebook.com/a,c1\nc2,,Missing post,,,,\n';
  const parsed = parseSocialCsv(csv, 'Asia/Bangkok');
  assert.equal(parsed.type, 'comment');
  assert.equal(parsed.entries.length, 1);
  assert.equal(parsed.entries[0].record.parentExternalCommentId, 'c1');
  assert.deepEqual(parsed.issues, [{ sourceRow: 3, reasonCode: 'MISSING_COMMENT_REFERENCE' }]);
});
