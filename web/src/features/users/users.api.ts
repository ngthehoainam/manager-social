import type { ApiResponse } from '@manager-social/shared';
import { api } from '../../lib/client/api';
import type { CreateUserInput, TemporaryPasswordResult, UpdateUserInput, User } from './users.types';

export async function getUsers(signal?: AbortSignal): Promise<User[]> {
  return (await api<ApiResponse<User[]>>('/users', { signal })).data;
}
export async function createUser(input: CreateUserInput): Promise<TemporaryPasswordResult> {
  return (await api<ApiResponse<TemporaryPasswordResult>>('/users', { method: 'POST', body: JSON.stringify(input) })).data;
}
export async function updateUser(id: string, input: UpdateUserInput): Promise<User> {
  return (await api<ApiResponse<User>>(`/users/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(input) })).data;
}
export async function resetUserPassword(id: string): Promise<TemporaryPasswordResult> {
  return (await api<ApiResponse<TemporaryPasswordResult>>(`/users/${encodeURIComponent(id)}/reset-password`, { method: 'POST' })).data;
}
export async function revokeUserSessions(id: string): Promise<void> {
  await api<ApiResponse<{ success: boolean }>>(`/users/${encodeURIComponent(id)}/revoke-sessions`, { method: 'POST' });
}
