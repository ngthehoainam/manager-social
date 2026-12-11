import 'server-only';
import { cookies } from 'next/headers';
import { backendFetch } from '@/lib/server/backend';

export async function socialGet<T>(path: string): Promise<T> {
  const cookie = await cookies();
  const response = await backendFetch(`/api/v1/social${path}`, { headers: { cookie: cookie.toString() }, cache: 'no-store' });
  if (!response.ok) throw new Error(`Unable to load social data (${response.status})`);
  return ((await response.json()) as { data: T }).data;
}
