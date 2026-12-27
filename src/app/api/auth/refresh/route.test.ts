// @vitest-environment node
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthError } from '@/lib/auth/errors';
import { GET } from './route';

const refresh = vi.hoisted(() => vi.fn());
const token = vi.hoisted(() => ({ value: '' }));
vi.mock('@/lib/auth/adapters', () => ({ getAuthAdapter: () => ({ refresh }) }));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => token }) }));

const open = () => GET(new NextRequest('http://shop.test/api/auth/refresh?next=/account'));
const later = Math.floor(Date.now() / 1000) + 900;
const tokens = {
  accessToken: 'new-access',
  refreshToken: 'new-refresh',
  accessExpiresAt: later,
  refreshExpiresAt: later
};

describe('GET /api/auth/refresh', () => {
  beforeEach(() => {
    refresh.mockReset();
    token.value = crypto.randomUUID(); // answers are kept for a while for each token
  });

  it('gives two tabs that ask at once the same new tokens', async () => {
    refresh.mockResolvedValue({ tokens });
    const answers = await Promise.all([open(), open()]);
    for (const res of answers) {
      expect(res.headers.get('location')).toBe('/account');
      expect(res.cookies.get('qc_cust_rt')?.value).toBe('new-refresh');
    }
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it.each(['SERVER_ERROR', 'RATE_LIMITED'] as const)(
    'keeps the session and waits a moment after %s',
    async (code) => {
      refresh.mockRejectedValue(new AuthError(code));
      const res = await open();
      expect(res.cookies.get('qc_cust_rt')).toBeUndefined();
      expect(res.cookies.get('qc_cust_wait')).toMatchObject({ value: '1', maxAge: 30 });
    }
  );

  it('ends the session when the backend refuses the token', async () => {
    refresh.mockRejectedValue(new AuthError('INVALID_REFRESH_TOKEN'));
    const res = await open();
    expect(res.cookies.get('qc_cust_rt')).toMatchObject({ value: '', maxAge: 0 });
    expect(res.cookies.get('qc_cust_wait')).toBeUndefined();
  });
});
