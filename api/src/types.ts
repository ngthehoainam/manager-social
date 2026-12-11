import type { CurrentUser } from '@tamviet/shared';
import type { Services } from './services';

export type AppEnv = {
  Bindings: Env & { JWT_SECRET: string };
  Variables: { user: CurrentUser; sessionId: string; requestId: string; services: Services };
};
