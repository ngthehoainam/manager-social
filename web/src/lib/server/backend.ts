import 'server-only';
import { getCloudflareContext } from '@opennextjs/cloudflare';

export async function backendFetch(path: string, init?: RequestInit): Promise<Response> {
  if (!path.startsWith('/api/v1/')) throw new Error('Invalid API path');
  if (process.env.NODE_ENV === 'development') {
    return fetch(`http://127.0.0.1:8787${path}`, { ...init, cache: 'no-store' });
  }
  const { env } = await getCloudflareContext({ async: true });
  return env.API.fetch(new Request(`https://api.internal${path}`, init));
}
