// Laravel customer auth (KAN-168): qc-backend /customer/v1/auth (KAN-162) through the typed client.
// Maps the backend's snake_case resources to our types and problem+json errors to AuthError.
import type { components } from '@kiranamart/api-customer';
import { createBackendClient } from '@/lib/api/backend';
import { AuthError, isAuthErrorCode } from '../errors';
import { currentForwardedHeaders } from '../forwarded-headers';
import type {
  CustomerAuthAdapter,
  CustomerUser,
  GooglePhoneRequired,
  OtpSent,
  SignInResult
} from '../types';

type Schemas = components['schemas'];
type FetchFn = (request: Request) => Promise<Response>;

interface ProblemBody {
  code?: unknown;
  detail?: unknown;
  message?: unknown;
  request_id?: unknown;
  errors?: unknown;
}

const unix = (value: string) => Math.floor(new Date(value).getTime() / 1000);

export function toUser(p: Schemas['CustomerProfileResource']): CustomerUser {
  return {
    id: p.id,
    name: p.name,
    phone: p.phone,
    email: p.email,
    emailVerified: p.email_verified,
    hasPassword: p.has_password,
    googleLinked: p.google_linked,
    profileCompleted: p.profile_completed
  };
}

function toSignIn(t: Schemas['CustomerTokensResource']): SignInResult {
  return {
    user: toUser(t.user),
    isNewCustomer: t.is_new_customer,
    tokens: {
      accessToken: t.access_token,
      accessExpiresAt: unix(t.access_token_expires_at),
      refreshToken: t.refresh_token,
      refreshExpiresAt: unix(t.refresh_token_expires_at)
    }
  };
}

/** problem+json (or Laravel's validation JSON) -> AuthError with the same code. */
export function toAuthError(body: unknown, response: Response): AuthError {
  const problem = (body && typeof body === 'object' ? body : {}) as ProblemBody;
  const retry = Number(response.headers.get('retry-after'));
  const retryAfter = Number.isFinite(retry) && retry > 0 ? retry : undefined;
  const requestId =
    typeof problem.request_id === 'string'
      ? problem.request_id
      : (response.headers.get('x-request-id') ?? undefined);
  const message =
    typeof problem.detail === 'string'
      ? problem.detail
      : typeof problem.message === 'string'
        ? problem.message
        : undefined;

  const fields: Record<string, string> = {};
  if (Array.isArray(problem.errors)) {
    for (const e of problem.errors as { field?: unknown; message?: unknown }[]) {
      if (typeof e.field === 'string' && typeof e.message === 'string')
        fields[e.field] ??= e.message;
    }
  }

  let code = isAuthErrorCode(problem.code) ? problem.code : undefined;
  if (!code) {
    if (response.status === 401) code = 'UNAUTHENTICATED';
    else if (response.status === 429) code = 'RATE_LIMITED';
    else if (response.status === 400 || response.status === 422) code = 'VALIDATION_FAILED';
    else code = 'SERVER_ERROR';
  }
  return new AuthError(code, { message, retryAfter, requestId, fields });
}

type Result<T> = { data?: T; error?: unknown; response: Response };

async function call<T>(
  run: () => Promise<Result<T>>
): Promise<{ data: T | undefined; response: Response }> {
  let result: Result<T>;
  try {
    result = await run();
  } catch {
    throw new AuthError('SERVER_ERROR', { message: 'The server could not be reached.' });
  }
  if (!result.response.ok) throw toAuthError(result.error, result.response);
  return { data: result.data, response: result.response };
}

function required<T>(data: T | undefined): T {
  if (data === undefined)
    throw new AuthError('SERVER_ERROR', { message: 'Empty answer from the server.' });
  return data;
}

const bearer = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });

interface LaravelAdapterOptions {
  fetch?: FetchFn;
  /** Browser IP + request id to pass to the backend (KAN-174); defaults to the current request. */
  forwardedHeaders?: () => Promise<Record<string, string>>;
}

export function createLaravelAuthAdapter(options: LaravelAdapterOptions = {}): CustomerAuthAdapter {
  const forwarded = options.forwardedHeaders ?? currentForwardedHeaders;
  const backendFetch: FetchFn = async (request) => {
    for (const [name, value] of Object.entries(await forwarded())) {
      if (!request.headers.has(name)) request.headers.set(name, value);
    }
    return (options.fetch ?? fetch)(request);
  };
  const api = () => createBackendClient({ fetch: backendFetch });

  return {
    async requestOtp(phone): Promise<OtpSent> {
      const { data } = await call(() => api().POST('/auth/otp/request', { body: { phone } }));
      const sent = required(data).data;
      return {
        phone: sent.phone,
        expiresAt: sent.expires_at,
        resendAvailableAt: sent.resend_available_at,
        resendsLeft: sent.resends_left
      };
    },

    async verifyOtp(phone, code, googleLinkToken) {
      const { data } = await call(() =>
        api().POST('/auth/otp/verify', {
          body: { phone, code, ...(googleLinkToken ? { google_link_token: googleLinkToken } : {}) }
        })
      );
      return toSignIn(required(data).data);
    },

    async register(input) {
      await call(() => api().POST('/auth/register', { body: input }));
    },

    async verifyEmail(token) {
      await call(() => api().POST('/auth/email/verify', { body: { token } }));
    },

    async resendVerification(email) {
      await call(() => api().POST('/auth/email/verification', { body: { email } }));
    },

    async login(email, password) {
      const { data } = await call(() => api().POST('/auth/login', { body: { email, password } }));
      return toSignIn(required(data).data);
    },

    async forgotPassword(email) {
      await call(() => api().POST('/auth/password/forgot', { body: { email } }));
    },

    async resetPassword(token, password) {
      await call(() => api().POST('/auth/password/reset', { body: { token, password } }));
    },

    async google(idToken): Promise<SignInResult | GooglePhoneRequired> {
      const { data, response } = await call(() =>
        api().POST('/auth/google', { body: { id_token: idToken } })
      );
      const body = required(data).data;
      if (response.status === 202 && 'google_link_token' in body) {
        return {
          status: 'phone_required',
          googleLinkToken: body.google_link_token,
          email: body.email,
          name: body.name
        };
      }
      return toSignIn(body as Schemas['CustomerTokensResource']);
    },

    async refresh(refreshToken) {
      const { data } = await call(() =>
        api().POST('/auth/refresh', { body: { refresh_token: refreshToken } })
      );
      return toSignIn(required(data).data);
    },

    async logout(accessToken) {
      try {
        await call(() => api().POST('/auth/logout', bearer(accessToken)));
      } catch (e) {
        // Already signed out on the backend: fine, the cookies are cleared anyway.
        if (!(e instanceof AuthError) || e.code !== 'UNAUTHENTICATED') throw e;
      }
    },

    async me(accessToken) {
      try {
        const { data } = await call(() => api().GET('/auth/me', bearer(accessToken)));
        return toUser(required(data).data);
      } catch (e) {
        if (e instanceof AuthError && e.code === 'UNAUTHENTICATED') return null;
        throw e;
      }
    },

    async updateProfile(accessToken, input) {
      const { data } = await call(() =>
        api().PATCH('/auth/me', {
          ...bearer(accessToken),
          body: { name: input.name, email: input.email ?? null }
        })
      );
      return toUser(required(data).data);
    }
  };
}
