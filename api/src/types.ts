import type { CurrentUser } from '@manager-social/shared';
import type { Services } from './services';

export type AppEnv = {
  Bindings: Env & {
    JWT_SECRET: string;
    SOCIAL_SECRET_KEY: string;
    GOOGLE_DRIVE_FOLDER_ID?: string;
    GOOGLE_SERVICE_ACCOUNT_JSON?: string;
  };
  Variables: { user: CurrentUser; sessionId: string; requestId: string; services: Services };
};
