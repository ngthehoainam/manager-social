import { HTTPException } from 'hono/http-exception';
export function validationHook(result: { success: boolean }) {
  if (!result.success) throw new HTTPException(400, { message: 'Invalid request data' });
}
