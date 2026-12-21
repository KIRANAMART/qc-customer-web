import { describe, expect, it, vi } from 'vitest';
import { AuthError } from '../errors';
import { createLaravelAuthAdapter } from './laravel';

const profile = {
  id: 'cus_1',
  name: 'Neha',
  phone: '+919876543210',
  email: null,
  email_verified: false,
  has_password: false,
  google_linked: false,
  profile_completed: false,
  created_at: '2026-12-21T10:00:00Z'
};

function backend(status: number, body: unknown, headers: Record<string, string> = {}) {
  const calls: Request[] = [];
  const fetch = vi.fn(async (req: Request) => {
    calls.push(req);
    return new Response(body === null ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json', ...headers }
    });
  });
  return { adapter: createLaravelAuthAdapter({ fetch }), calls };
}

describe('laravel customer auth adapter', () => {
  it('verifies an OTP and maps tokens + user', async () => {
    const { adapter, calls } = backend(200, {
      data: {
        token_type: 'Bearer',
        access_token: 'qcca_x',
        access_token_expires_at: '2026-12-21T10:15:00Z',
        refresh_token: 'qccr_y',
        refresh_token_expires_at: '2027-01-20T10:00:00Z',
        is_new_customer: true,
        user: profile
      }
    });
    const result = await adapter.verifyOtp('+919876543210', '123456', null);
    expect(calls[0]!.url).toBe('http://localhost:8001/customer/v1/auth/otp/verify');
    expect(await calls[0]!.json()).toEqual({ phone: '+919876543210', code: '123456' });
    expect(result.isNewCustomer).toBe(true);
    expect(result.tokens.accessExpiresAt).toBe(Date.parse('2026-12-21T10:15:00Z') / 1000);
    expect(result.user).toMatchObject({
      id: 'cus_1',
      phone: '+919876543210',
      profileCompleted: false
    });
  });

  it('turns problem+json into AuthError with Retry-After and request id', async () => {
    const { adapter } = backend(
      429,
      { code: 'OTP_RESEND_LIMIT', detail: 'Too many codes.', request_id: 'req_1' },
      { 'Retry-After': '600' }
    );
    const error = await adapter.requestOtp('+919876543210').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AuthError);
    expect(error).toMatchObject({
      code: 'OTP_RESEND_LIMIT',
      retryAfter: 600,
      requestId: 'req_1',
      message: 'Too many codes.'
    });
  });

  it('maps validation errors to fields', async () => {
    const { adapter } = backend(400, {
      code: 'VALIDATION_FAILED',
      detail: 'The request has invalid fields.',
      errors: [{ field: 'password', message: 'Too weak.' }]
    });
    await expect(
      adapter.register({ name: 'N', email: 'n@example.com', password: 'x' })
    ).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      fields: { password: 'Too weak.' }
    });
  });

  it('Google 202 asks for a mobile', async () => {
    const { adapter } = backend(202, {
      data: {
        status: 'phone_required',
        google_link_token: 'gl_1',
        google_link_token_expires_at: null,
        email: 'a@b.c',
        name: 'A'
      }
    });
    expect(await adapter.google('jwt')).toEqual({
      status: 'phone_required',
      googleLinkToken: 'gl_1',
      email: 'a@b.c',
      name: 'A'
    });
  });

  it('me() is null for an expired token, and sends the bearer token', async () => {
    const { adapter, calls } = backend(401, {
      code: 'UNAUTHENTICATED',
      detail: 'Sign in to continue.'
    });
    expect(await adapter.me('qcca_old')).toBeNull();
    expect(calls[0]!.headers.get('authorization')).toBe('Bearer qcca_old');
  });

  it('a network failure is SERVER_ERROR', async () => {
    const adapter = createLaravelAuthAdapter({
      fetch: () => Promise.reject(new TypeError('fetch failed'))
    });
    await expect(adapter.login('a@b.c', 'x')).rejects.toMatchObject({ code: 'SERVER_ERROR' });
  });

  it('passes the browser IP and request id to the backend (KAN-174)', async () => {
    const calls: Request[] = [];
    const adapter = createLaravelAuthAdapter({
      fetch: async (req) => {
        calls.push(req);
        return new Response(
          JSON.stringify({
            data: {
              phone: '+919876543210',
              expires_at: '2026-12-21T10:05:00Z',
              resend_available_at: '2026-12-21T10:00:30Z',
              resends_left: 3
            }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      },
      forwardedHeaders: async () => ({
        'X-Forwarded-For': '203.0.113.7',
        'X-Request-Id': 'req_abc12345'
      })
    });
    await adapter.requestOtp('+919876543210');
    expect(calls[0]?.headers.get('x-forwarded-for')).toBe('203.0.113.7');
    expect(calls[0]?.headers.get('x-request-id')).toBe('req_abc12345');
  });
});
