import { backendFetch } from '@/lib/server/backend';

export const dynamic = 'force-dynamic';
async function proxy(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const [resource] = path;
  const desktop =
    resource === 'desktop' && (path.join('/') === 'desktop/import-batches' || /^desktop\/connections\/[^/]+\/access$/.test(path.join('/')));
  if (resource !== 'auth' && resource !== 'users' && resource !== 'social' && !desktop) return new Response(null, { status: 404 });
  const url = new URL(request.url);
  // A fixed destination and encoded segments prevent this route becoming an open proxy.
  const destination = `/api/v1/${path.map(encodeURIComponent).join('/')}${url.search}`;
  const headers = new Headers();
  for (const key of desktop ? ['authorization', 'content-type'] : ['cookie', 'content-type', 'origin', 'cf-connecting-ip']) {
    const value = request.headers.get(key);
    if (value) headers.set(key, value);
  }
  try {
    const upstream = await backendFetch(destination, {
      method: request.method,
      headers,
      body: ['GET', 'HEAD'].includes(request.method) ? undefined : request.body,
      // Streaming requests in Node development require duplex.
      ...(['GET', 'HEAD'].includes(request.method) ? {} : { duplex: 'half' })
    });
    const responseHeaders = new Headers(upstream.headers);
    if (process.env.NODE_ENV === 'development') {
      // Node fetch decompresses the body but retains the upstream wire headers.
      responseHeaders.delete('content-encoding');
      responseHeaders.delete('content-length');
    }
    responseHeaders.set('Cache-Control', 'no-store');
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return Response.json({ error: { code: 'SERVICE_UNAVAILABLE', message: 'API is unavailable' } }, { status: 503 });
  }
}
export { proxy as GET, proxy as POST, proxy as PATCH };
