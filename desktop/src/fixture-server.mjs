import { createServer } from 'node:http';

const token = process.env.FIXTURE_API_TOKEN || 'local-fixture-token';
const port = Number(process.env.FIXTURE_PORT || 9898);
const records = {
  '/posts': [
    {
      type: 'post',
      externalPostId: 'fixture-post-1',
      content: 'Bài viết thử',
      sourceTimezone: 'Asia/Bangkok',
      publishedAt: '2026-10-15T10:00:00+07:00',
      observedAt: '2026-10-16T10:00:00+07:00',
      metrics: { interactions: 3, commentsReported: 1 },
      author: { displayName: 'Tác giả thử', externalId: 'fixture-author-1', identityNamespace: 'facebook-user' }
    }
  ],
  '/comments': [
    {
      type: 'comment',
      externalPostId: 'fixture-post-1',
      externalCommentId: 'fixture-comment-1',
      content: 'Bình luận thử',
      sourceTimezone: 'Asia/Bangkok',
      publishedAt: '2026-10-15T11:00:00+07:00',
      author: { displayName: 'Tác giả thử', externalId: 'fixture-author-1', identityNamespace: 'facebook-user' }
    }
  ]
};
createServer((request, response) => {
  response.setHeader('Content-Type', 'application/json');
  if (request.headers.authorization !== `Bearer ${token}`) {
    response.writeHead(401);
    response.end(JSON.stringify({ error: 'Unauthorized' }));
    return;
  }
  if (!Object.hasOwn(records, request.url)) {
    response.writeHead(404);
    response.end(JSON.stringify({ error: 'Not found' }));
    return;
  }
  response.end(JSON.stringify({ data: records[request.url] }));
}).listen(port, '127.0.0.1', () => console.log(`Fixture API listening on http://127.0.0.1:${port}`));
