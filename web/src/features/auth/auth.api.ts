import type { ApiResponse } from '@manager-social/shared';
import { api } from '../../lib/client/api';
import type { ChangePasswordInput, LoginCredentials, LoginResult } from './auth.types';

export async function login(input: LoginCredentials): Promise<LoginResult> {
  return (await api<ApiResponse<LoginResult>>('/auth/login', { method: 'POST', body: JSON.stringify(input) })).data;
}
export async function logout(): Promise<void> {
  await api<ApiResponse<{ success: boolean }>>('/auth/logout', { method: 'POST' });
}
export async function changePassword(input: ChangePasswordInput): Promise<void> {
  await api<ApiResponse<{ success: boolean }>>('/auth/change-password', { method: 'POST', body: JSON.stringify(input) });
}
