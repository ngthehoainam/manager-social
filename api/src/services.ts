import { createAuthRepository } from './modules/auth/auth.repository';
import { createAuthService } from './modules/auth/auth.service';
import { createUsersRepository } from './modules/users/users.repository';
import { createUsersService } from './modules/users/users.service';

export function createServices(db: D1Database, jwtSecret: string) {
  return {
    auth: createAuthService(createAuthRepository(db), jwtSecret),
    users: createUsersService(createUsersRepository(db))
  };
}

export type Services = ReturnType<typeof createServices>;
