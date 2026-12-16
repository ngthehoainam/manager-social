import type { ApiError } from '@manager-social/shared';

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly detail: string = ''
  ) {
    super(code);
    this.name = 'ApiRequestError';
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const response = await fetch(`/api/v1${path}`, { ...init, headers, credentials: 'same-origin', cache: 'no-store' });
  if (!response.ok) {
    if (response.status === 401 && path !== '/auth/login') {
      const locale = window.location.pathname.split('/')[1] === 'en' ? 'en' : 'vi';
      window.location.assign(`/${locale}/login`);
    }
    const body = (await response.json().catch(() => null)) as ApiError | null;
    throw new ApiRequestError(response.status, body?.error?.code ?? `HTTP_${response.status}`, body?.error?.message ?? '');
  }
  return (await response.json()) as T;
}
