// Errors of our own /api/* routes outside login (KAN-266): one shape for the backend's
// problem+json, our validation and an unreachable backend. Login keeps its AuthError (KAN-168).

export type ApiErrorCode =
  | 'VALIDATION_FAILED'
  | 'UNAUTHENTICATED'
  /** Our own routes refuse cross-site or non-JSON requests. */
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'ADDRESS_LIMIT_REACHED'
  | 'PLACE_ALREADY_SERVED'
  /** Typed codes only; coupons of the list still work (KAN-447). */
  | 'COUPON_TOO_MANY_TRIES'
  /** The customer said yes to prices that are not the ones of now (KAN-448). */
  | 'PRICES_CHANGED'
  /** An item is sold out, or the store closed, since the page was loaded (KAN-452). */
  | 'CART_NOT_READY'
  /** No place search in this environment, or the provider failed. */
  | 'PLACES_UNAVAILABLE'
  /** Network failure, 5xx or an answer we do not know. */
  | 'SERVER_ERROR';

const STATUS: Record<ApiErrorCode, number> = {
  VALIDATION_FAILED: 422,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  RATE_LIMITED: 429,
  ADDRESS_LIMIT_REACHED: 409,
  PLACE_ALREADY_SERVED: 409,
  COUPON_TOO_MANY_TRIES: 429,
  PRICES_CHANGED: 409,
  CART_NOT_READY: 409,
  PLACES_UNAVAILABLE: 503,
  SERVER_ERROR: 502
};

export function isApiErrorCode(code: unknown): code is ApiErrorCode {
  return typeof code === 'string' && Object.hasOwn(STATUS, code);
}

export interface ApiErrorBody {
  code: ApiErrorCode;
  message: string;
  retry_after?: number;
  request_id?: string;
  /** Field name -> first message. */
  fields?: Record<string, string>;
}

interface ApiErrorOptions {
  message?: string;
  retryAfter?: number;
  requestId?: string;
  fields?: Record<string, string>;
}

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly retryAfter?: number;
  readonly requestId?: string;
  readonly fields: Record<string, string>;

  constructor(code: ApiErrorCode, options: ApiErrorOptions = {}) {
    super(options.message ?? code);
    this.name = 'ApiError';
    this.code = code;
    this.retryAfter = options.retryAfter;
    this.requestId = options.requestId;
    this.fields = options.fields ?? {};
  }

  get status(): number {
    return STATUS[this.code];
  }

  toBody(): ApiErrorBody {
    return {
      code: this.code,
      message: this.message,
      ...(this.retryAfter !== undefined ? { retry_after: this.retryAfter } : {}),
      ...(this.requestId ? { request_id: this.requestId } : {}),
      ...(Object.keys(this.fields).length > 0 ? { fields: this.fields } : {})
    };
  }
}

export function isApiError(e: unknown, code?: ApiErrorCode): e is ApiError {
  return e instanceof ApiError && (code === undefined || e.code === code);
}

export const signInRequired = () =>
  new ApiError('UNAUTHENTICATED', { message: 'Sign in to continue.' });
