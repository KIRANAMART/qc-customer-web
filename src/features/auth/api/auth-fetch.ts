// Calls our own /api/auth/* route handlers (same origin, JSON). Tokens never reach this code:
// they live in httpOnly cookies the route handlers set (KAN-168).
import { AuthApiError } from './auth-api-error';

export async function authFetch<T = void>(
  path: string,
  options: { method?: 'POST' | 'PATCH' | 'GET'; body?: unknown } = {}
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/auth/${path}`, {
      method: options.method ?? 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      credentials: 'same-origin',
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {})
    });
  } catch {
    throw new AuthApiError(0, { code: 'NETWORK', message: 'Network error' });
  }
  if (res.status === 204) {
    return undefined as T;
  }
  const text = await res.text();
  const body: unknown = text ? JSON.parse(text) : undefined;
  if (!res.ok) {
    const errorBody = (body ?? {}) as Partial<ConstructorParameters<typeof AuthApiError>[1]>;
    throw new AuthApiError(res.status, {
      ...errorBody,
      code: errorBody.code ?? 'SERVER_ERROR',
      request_id: errorBody.request_id ?? res.headers.get('x-request-id') ?? undefined
    });
  }
  return body as T;
}
