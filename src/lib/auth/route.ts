// Shared wrapper for the /api/auth/* route handlers (KAN-168): CSRF check, JSON body, zod
// validation and AuthError -> JSON. Each route file stays one small operation.
import { NextResponse, type NextRequest } from 'next/server';
import type { z } from 'zod';
import { AuthError } from './errors';
import { isSameOriginJson } from './session';

export function authErrorResponse(error: unknown): NextResponse {
  const authError =
    error instanceof AuthError
      ? error
      : new AuthError('SERVER_ERROR', { message: 'Something went wrong. Try again.' });
  if (!(error instanceof AuthError)) console.error('auth route failed', error);
  const res = NextResponse.json(authError.toBody(), { status: authError.status });
  if (authError.retryAfter) res.headers.set('Retry-After', String(authError.retryAfter));
  return res;
}

/** POST/PATCH handler with a validated JSON body. */
export function jsonAuthRoute<S extends z.ZodType>(
  schema: S,
  handler: (body: z.infer<S>, req: NextRequest) => Promise<NextResponse>
) {
  return async (req: NextRequest): Promise<NextResponse> => {
    if (!isSameOriginJson(req)) {
      return authErrorResponse(
        new AuthError('FORBIDDEN', { message: 'Cross-site request refused.' })
      );
    }
    let raw: unknown;
    try {
      raw = await req.json();
    } catch {
      raw = undefined;
    }
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues)
        fields[String(issue.path[0] ?? 'body')] ??= issue.message;
      return authErrorResponse(
        new AuthError('VALIDATION_FAILED', { message: 'Some fields are not valid.', fields })
      );
    }
    try {
      return await handler(parsed.data, req);
    } catch (error) {
      return authErrorResponse(error);
    }
  };
}
