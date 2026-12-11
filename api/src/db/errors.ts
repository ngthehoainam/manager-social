const conflictMessages = {
  user_email: 'Email already exists'
};

export class RepositoryConflictError extends Error {
  constructor(
    readonly field: keyof typeof conflictMessages,
    cause: unknown
  ) {
    super(conflictMessages[field], { cause });
    this.name = 'RepositoryConflictError';
  }
}

// D1 can wrap the underlying SQLite exception.
export function matchesDatabaseError(error: unknown, pattern: RegExp): boolean {
  return error instanceof Error && (pattern.test(error.message) || (error.cause !== error && matchesDatabaseError(error.cause, pattern)));
}
