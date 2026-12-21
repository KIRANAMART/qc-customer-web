// Error thrown by the auth hooks when our /api/auth/* route answers with an error (KAN-168).
import type { AuthErrorBody, AuthErrorCode } from '@/lib/auth/errors';

export type ClientAuthErrorCode = AuthErrorCode | 'NETWORK';

export class AuthApiError extends Error {
  readonly code: ClientAuthErrorCode;
  readonly status: number;
  readonly retryAfter?: number;
  readonly requestId?: string;
  readonly fields: Record<string, string>;

  constructor(
    status: number,
    body: Omit<Partial<AuthErrorBody>, 'code'> & { code: ClientAuthErrorCode }
  ) {
    super(body.message ?? body.code);
    this.name = 'AuthApiError';
    this.status = status;
    this.code = body.code;
    this.retryAfter = body.retry_after;
    this.requestId = body.request_id;
    this.fields = body.fields ?? {};
  }
}

export function isAuthApiError(e: unknown): e is AuthApiError {
  return e instanceof AuthApiError;
}
