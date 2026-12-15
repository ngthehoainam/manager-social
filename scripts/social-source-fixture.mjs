import { createServer } from 'node:http';

const port = Number(process.env.SOCIAL_FIXTURE_PORT ?? 9898);
const token = process.env.SOCIAL_FIXTURE_TOKEN;

if (!token) {
  throw new Error('Set SOCIAL_FIXTURE_TOKEN before starting the social source fixture.');
}

const posts = [
  {
    id: 'fixture-post-001',
    groupId: 'fixture-group-001',
    url: 'https://www.facebook.com/example/posts/fixture-post-001',
    message: 'Bài viết mẫu từ API nguồn thử nghiệm',
    publishedAt: '2026-12-12T09:00:00+07:00',
    author: { id: 'fixture-author-001', name: 'Tác giả thử nghiệm' },
    metrics: { likes: 12, comments: 3, shares: 1 },
    observedAt: '2026-12-12T10:00:00+07:00'
  }
];

const comments = [
  {
    id: 'fixture-comment-001',
    postId: 'fixture-post-001',
    parentId: null,
    message: 'Bình luận mẫu từ API nguồn thử nghiệm',
    publishedAt: '2026-12-12T09:30:00+07:00',
    author: { id: 'fixture-author-002', name: 'Người bình luận thử nghiệm' }
  }
];

const server = createServer((request, response) => {
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');

  if (request.headers.authorization !== `Bearer ${token}`) {
    response.writeHead(401).end(JSON.stringify({ error: 'Unauthorized' }));
    return;
  }

  const url = new URL(request.url ?? '/', `http://127.0.0.1:${port}`);
  const data = url.pathname === '/v1/posts' ? posts : url.pathname === '/v1/comments' ? comments : null;
  if (!data) {
    response.writeHead(404).end(JSON.stringify({ error: 'Not found' }));
    return;
  }

  response.writeHead(200).end(JSON.stringify({ data }));
});

server.listen(port, '127.0.0.1', () => {
  process.stdout.write(`Social source fixture listening at http://127.0.0.1:${port}\n`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
