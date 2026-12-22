// Browser side of our own /api/* routes outside login (KAN-266). Tokens never reach this code.
import { ApiError, isApiErrorCode, type ApiErrorBody } from './errors';

interface Options {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

const HEADERS = { 'Content-Type': 'application/json', Accept: 'application/json' };

let refreshing: Promise<boolean> | null = null;

/** One refresh for all calls that failed together: the refresh token works only once. */
function refreshSession(): Promise<boolean> {
  refreshing ??= fetch('/api/auth/refresh', { method: 'POST', headers: HEADERS, body: '{}' })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

async function send(path: string, { method = 'GET', body, signal }: Options): Promise<Response> {
  try {
    return await fetch(`/api/${path}`, {
      method,
      headers: HEADERS,
      credentials: 'same-origin',
      signal,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    });
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new ApiError('SERVER_ERROR', { message: 'Network error' });
  }
}

export async function apiFetch<T = void>(path: string, options: Options = {}): Promise<T> {
  let res = await send(path, options);
  // The access token lives 15 minutes: refresh it once and try again.
  if (res.status === 401 && (await refreshSession())) res = await send(path, options);
  if (res.status === 204) return undefined as T;

  const body: unknown = await res.json().catch(() => undefined);
  if (res.ok) return body as T;
  const error = (body ?? {}) as Partial<ApiErrorBody>;
  throw new ApiError(isApiErrorCode(error.code) ? error.code : 'SERVER_ERROR', {
    message: error.message,
    retryAfter: error.retry_after,
    requestId: error.request_id ?? res.headers.get('x-request-id') ?? undefined,
    fields: error.fields
  });
}
