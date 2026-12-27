// Shared wrapper for our /api/* route handlers outside login (KAN-266): same-origin JSON check,
// zod validation and ApiError -> JSON. Each route file stays one small operation.
import { NextResponse, type NextRequest } from 'next/server';
import type { z } from 'zod';
import { isSameOriginJson } from '@/lib/auth/session';
import { ApiError } from './errors';

export function apiErrorResponse(error: unknown): NextResponse {
  if (!(error instanceof ApiError)) console.error('api route failed', error);
  const apiError =
    error instanceof ApiError
      ? error
      : new ApiError('SERVER_ERROR', { message: 'Something went wrong. Try again.' });
  const res = NextResponse.json(apiError.toBody(), { status: apiError.status });
  if (apiError.retryAfter) res.headers.set('Retry-After', String(apiError.retryAfter));
  return res;
}

function parse<S extends z.ZodType>(schema: S, raw: unknown): z.infer<S> {
  const parsed = schema.safeParse(raw);
  if (parsed.success) return parsed.data;
  const fields: Record<string, string> = {};
  for (const issue of parsed.error.issues)
    fields[String(issue.path[0] ?? 'body')] ??= issue.message;
  throw new ApiError('VALIDATION_FAILED', { message: 'Some fields are not valid.', fields });
}

/** Reads something (KAN-378): the answer of the handler as JSON, never kept by a cache. */
export function readRoute<Context, T>(handler: (req: NextRequest, context: Context) => Promise<T>) {
  return async (req: NextRequest, context: Context): Promise<NextResponse> => {
    try {
      const res = NextResponse.json(await handler(req, context));
      res.headers.set('Cache-Control', 'private, no-store');
      return res;
    } catch (error) {
      return apiErrorResponse(error);
    }
  };
}

/** Changes something without a body (delete, make default, refresh). Still same-origin JSON only. */
export function actionRoute<Context = unknown>(
  handler: (req: NextRequest, context: Context) => Promise<NextResponse>
) {
  return async (req: NextRequest, context: Context): Promise<NextResponse> => {
    try {
      if (!isSameOriginJson(req)) {
        throw new ApiError('FORBIDDEN', { message: 'Cross-site request refused.' });
      }
      return await handler(req, context);
    } catch (error) {
      return apiErrorResponse(error);
    }
  };
}

/** The same with a validated JSON body. */
export function jsonRoute<S extends z.ZodType, Context = unknown>(
  schema: S,
  handler: (body: z.infer<S>, req: NextRequest, context: Context) => Promise<NextResponse>
) {
  return actionRoute<Context>(async (req, context) => {
    const raw: unknown = await req.json().catch(() => undefined);
    return handler(parse(schema, raw), req, context);
  });
}
