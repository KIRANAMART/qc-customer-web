import { afterEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse } from '@/test/render-with-query';
import { apiFetch } from './client-fetch';

afterEach(() => vi.unstubAllGlobals());

/** Answers in order per path. */
function server(answers: Record<string, Response[]>) {
  const fetchMock = vi.fn((url: string) => Promise.resolve(answers[url]!.shift()!));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
const signedOut = () => jsonResponse(401, { code: 'UNAUTHENTICATED', message: 'x' });

describe('apiFetch', () => {
  it('refreshes an expired session once for calls that fail together', async () => {
    const fetchMock = server({
      '/api/addresses': [
        signedOut(),
        signedOut(),
        jsonResponse(200, { ok: 1 }),
        jsonResponse(200, { ok: 2 })
      ],
      '/api/auth/refresh': [jsonResponse(204)]
    });
    const answers = await Promise.all([apiFetch('addresses'), apiFetch('addresses')]);
    expect(answers).toEqual([{ ok: 1 }, { ok: 2 }]);
    expect(fetchMock.mock.calls.filter(([url]) => url === '/api/auth/refresh')).toHaveLength(1);
  });

  it('gives the 401 on when the session has ended', async () => {
    server({ '/api/addresses': [signedOut()], '/api/auth/refresh': [signedOut()] });
    await expect(apiFetch('addresses')).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
  });

  it('knows a broken network and an answer that is not JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('failed')));
    await expect(apiFetch('addresses')).rejects.toMatchObject({ code: 'SERVER_ERROR' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>', { status: 502 })));
    await expect(apiFetch('addresses')).rejects.toMatchObject({ code: 'SERVER_ERROR' });
  });
});
