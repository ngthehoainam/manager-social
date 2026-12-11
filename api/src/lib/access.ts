import type { CurrentUser } from '@manager-social/shared';
import { AppError } from './errors';

export interface WriteContext {
  user: CurrentUser;
  requestId: string;
}

export function assertSuperAdmin(user: CurrentUser): void {
  if (user.role !== 'super_admin') throw new AppError('FORBIDDEN', 'Super admin required');
}
