import { ApiRequestError } from './api';

export type UiErrorKey =
  | 'errors.credentials'
  | 'errors.rateLimit'
  | 'errors.unavailable'
  | 'errors.invalid'
  | 'errors.emailExists'
  | 'errors.forbidden'
  | 'errors.currentPassword';

export function loginErrorKey(error: unknown): UiErrorKey {
  if (error instanceof ApiRequestError) {
    if (error.status === 401) return 'errors.credentials';
    if (error.status === 429) return 'errors.rateLimit';
  }
  return 'errors.unavailable';
}

export function userErrorKey(error: unknown): UiErrorKey {
  if (error instanceof ApiRequestError) {
    if (error.status === 409) return 'errors.emailExists';
    if (error.status === 400) return 'errors.invalid';
    if (error.status === 403) return 'errors.forbidden';
  }
  return 'errors.unavailable';
}

export function passwordErrorKey(error: unknown): UiErrorKey {
  if (error instanceof ApiRequestError) {
    if (error.status === 400) return 'errors.currentPassword';
    if (error.status === 429) return 'errors.rateLimit';
  }
  return 'errors.unavailable';
}
