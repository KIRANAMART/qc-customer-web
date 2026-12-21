// Auth failures every adapter reports the same way (KAN-168), so route handlers and screens
// don't care whether the mock or the Laravel backend answered. Codes are the backend's
// problem+json codes (qc-backend docs/customer-auth.md) plus a few of our own.

export type AuthErrorCode =
  | 'OTP_INVALID'
  | 'OTP_EXPIRED'
  | 'OTP_LOCKED'
  | 'OTP_RESEND_TOO_SOON'
  | 'OTP_RESEND_LIMIT'
  | 'INVALID_CREDENTIALS'
  | 'ACCOUNT_LOCKED'
  | 'ACCOUNT_DISABLED'
  | 'EMAIL_NOT_VERIFIED'
  | 'EMAIL_TAKEN'
  | 'PHONE_TAKEN'
  | 'LINK_INVALID'
  | 'GOOGLE_TOKEN_INVALID'
  | 'GOOGLE_SIGN_IN_UNAVAILABLE'
  | 'INVALID_REFRESH_TOKEN'
  | 'REFRESH_TOKEN_REUSED'
  | 'UNAUTHENTICATED'
  | 'RATE_LIMITED'
  | 'VALIDATION_FAILED'
  /** Our own route handlers refuse cross-site or non-JSON requests. */
  | 'FORBIDDEN'
  /** Network failure or 5xx. */
  | 'SERVER_ERROR';

const STATUS: Record<AuthErrorCode, number> = {
  OTP_INVALID: 400,
  OTP_EXPIRED: 400,
  OTP_LOCKED: 423,
  OTP_RESEND_TOO_SOON: 429,
  OTP_RESEND_LIMIT: 429,
  INVALID_CREDENTIALS: 401,
  ACCOUNT_LOCKED: 423,
  ACCOUNT_DISABLED: 403,
  EMAIL_NOT_VERIFIED: 403,
  EMAIL_TAKEN: 409,
  PHONE_TAKEN: 409,
  LINK_INVALID: 400,
  GOOGLE_TOKEN_INVALID: 401,
  GOOGLE_SIGN_IN_UNAVAILABLE: 503,
  INVALID_REFRESH_TOKEN: 401,
  REFRESH_TOKEN_REUSED: 401,
  UNAUTHENTICATED: 401,
  RATE_LIMITED: 429,
  VALIDATION_FAILED: 422,
  FORBIDDEN: 403,
  SERVER_ERROR: 502
};

const KNOWN = new Set(Object.keys(STATUS));

export function isAuthErrorCode(code: unknown): code is AuthErrorCode {
  return typeof code === 'string' && KNOWN.has(code);
}

export interface AuthErrorBody {
  code: AuthErrorCode;
  message: string;
  retry_after?: number;
  request_id?: string;
  /** Field name -> first message. */
  fields?: Record<string, string>;
}

export class AuthError extends Error {
  readonly code: AuthErrorCode;
  readonly retryAfter?: number;
  readonly requestId?: string;
  readonly fields: Record<string, string>;

  constructor(
    code: AuthErrorCode,
    options: {
      message?: string;
      retryAfter?: number;
      requestId?: string;
      fields?: Record<string, string>;
    } = {}
  ) {
    super(options.message ?? code);
    this.name = 'AuthError';
    this.code = code;
    this.retryAfter = options.retryAfter;
    this.requestId = options.requestId;
    this.fields = options.fields ?? {};
  }

  /** HTTP status our own /api/auth/* routes answer with. */
  get status(): number {
    return STATUS[this.code];
  }

  toBody(): AuthErrorBody {
    return {
      code: this.code,
      message: this.message,
      ...(this.retryAfter !== undefined ? { retry_after: this.retryAfter } : {}),
      ...(this.requestId ? { request_id: this.requestId } : {}),
      ...(Object.keys(this.fields).length > 0 ? { fields: this.fields } : {})
    };
  }
}
