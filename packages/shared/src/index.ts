import { z } from 'zod';

export type { ApiResponse, UserDto, TemporaryPasswordResult } from './contracts';
export * from './social';
export * from './social-csv';

export const roles = ['super_admin', 'branch_manager'] as const;
export type Role = (typeof roles)[number];
export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  mustChangePassword: boolean;
}
export interface ApiError {
  error: { code: string; message: string; requestId?: string };
}
export const loginSchema = z.object({ email: z.email().toLowerCase(), password: z.string().min(1).max(128) });
export const passwordSchema = z.string().min(12).max(128);
export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1).max(128), newPassword: passwordSchema })
  .refine((v) => v.currentPassword !== v.newPassword, {
    message: 'New password must differ from the current password',
    path: ['newPassword']
  });
export const createUserSchema = z.object({
  email: z.email().toLowerCase(),
  name: z.string().trim().min(1).max(120),
  role: z.enum(roles)
});

export const updateUserSchema = createUserSchema.omit({ email: true }).extend({ active: z.boolean() });

export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
