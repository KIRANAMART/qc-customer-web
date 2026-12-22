// Calls qc-backend from the server with the typed client (KAN-266): passes the browser's IP and
// request id on (KAN-174) and turns problem+json answers into ApiError.
import type { CustomerApiClient } from '@kiranamart/api-customer';
import { currentForwardedHeaders } from '@/lib/auth/forwarded-headers';
import { createBackendClient } from './backend';
import { ApiError, isApiErrorCode, type ApiErrorCode } from './errors';

export type BackendFetch = (request: Request) => Promise<Response>;

export interface BackendOptions {
  fetch?: BackendFetch;
  forwardedHeaders?: () => Promise<Record<string, string>>;
}

type Result<T> = { data?: T; error?: unknown; response: Response };

/** Pages wait for the delivery check, so a hanging backend may not hold them for long. */
const TIMEOUT_MS = 8_000;

export function backendClient(options: BackendOptions = {}): CustomerApiClient {
  const forwarded = options.forwardedHeaders ?? currentForwardedHeaders;
  return createBackendClient({
    fetch: async (request) => {
      for (const [name, value] of Object.entries(await forwarded())) {
        if (!request.headers.has(name)) request.headers.set(name, value);
      }
      return (options.fetch ?? fetch)(
        new Request(request, { signal: AbortSignal.timeout(TIMEOUT_MS) })
      );
    }
  });
}

export const bearer = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });

function codeOf(body: Record<string, unknown>, status: number): ApiErrorCode {
  if (isApiErrorCode(body.code)) return body.code;
  if (status === 400 || status === 422) return 'VALIDATION_FAILED';
  if (status === 401) return 'UNAUTHENTICATED';
  if (status === 404) return 'NOT_FOUND';
  if (status === 429) return 'RATE_LIMITED';
  return 'SERVER_ERROR';
}

function toApiError(body: unknown, response: Response): ApiError {
  const problem = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const fields: Record<string, string> = {};
  if (Array.isArray(problem.errors)) {
    for (const e of problem.errors as { field?: unknown; message?: unknown }[]) {
      if (typeof e.field === 'string' && typeof e.message === 'string')
        fields[e.field] ??= e.message;
    }
  }
  const retry = Number(response.headers.get('retry-after'));
  return new ApiError(codeOf(problem, response.status), {
    message: typeof problem.detail === 'string' ? problem.detail : undefined,
    retryAfter: retry > 0 ? retry : undefined,
    requestId:
      typeof problem.request_id === 'string'
        ? problem.request_id
        : (response.headers.get('x-request-id') ?? undefined),
    fields
  });
}

/** Runs one call of the typed client; answers its body or throws ApiError. */
export async function callBackend<T>(run: () => Promise<Result<T>>): Promise<T> {
  let result: Result<T>;
  try {
    result = await run();
  } catch {
    throw new ApiError('SERVER_ERROR', { message: 'The server could not be reached.' });
  }
  if (!result.response.ok) throw toApiError(result.error, result.response);
  return result.data as T;
}
