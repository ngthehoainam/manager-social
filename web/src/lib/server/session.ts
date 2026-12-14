import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { CurrentUser } from '@manager-social/shared';
import { backendFetch } from './backend';

// Returns the signed-in user even when they still must choose a new password.
export const getSessionUser = cache(async (locale: string): Promise<CurrentUser> => {
  const cookie = await cookies();
  if (!cookie.has('tv_session')) redirect(`/${locale}/login`);
  const response = await backendFetch('/api/v1/auth/me', { headers: { cookie: cookie.toString() } });
  if (response.status === 401) redirect(`/${locale}/login`);
  if (!response.ok) throw new Error('Unable to load session');
  const payload = (await response.json()) as { data: CurrentUser };
  return payload.data;
});
// Every console page goes through here: accounts reset by an admin cannot use the app until they change the password.
export async function requireUser(locale: string): Promise<CurrentUser> {
  const user = await getSessionUser(locale);
  if (user.mustChangePassword) redirect(`/${locale}/change-password`);
  return user;
}
