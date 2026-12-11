import type { Role } from './index';

export interface ApiResponse<T> {
  data: T;
}

export interface UserDto {
  id: string;
  email: string;
  name: string;
  role: Role;
  active: number;
  must_change_password: number;
  last_login_at: number | null;
  created_at: number;
}

export interface TemporaryPasswordResult {
  user: UserDto;
  temporaryPassword: string;
}
