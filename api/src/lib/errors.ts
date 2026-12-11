export type AppErrorCode =
  | 'AUTH_REQUIRED'
  | 'INVALID_SESSION'
  | 'SESSION_REVOKED'
  | 'AUTH_NOT_CONFIGURED'
  | 'INVALID_CREDENTIALS'
  | 'LOGIN_RATE_LIMITED'
  | 'FORBIDDEN'
  | 'PASSWORD_CHANGE_REQUIRED'
  | 'INVALID_CURRENT_PASSWORD'
  | 'USER_NOT_FOUND'
  | 'USER_EMAIL_EXISTS'
  | 'SELF_MODIFICATION_FORBIDDEN';

export class AppError extends Error {
  constructor(
    readonly code: AppErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'AppError';
  }
}
