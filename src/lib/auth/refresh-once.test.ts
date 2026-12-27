import { afterEach, describe, expect, it, vi } from 'vitest';
import { refreshOnce } from './refresh-once';
import type { SignInResult } from './types';

const result = (accessToken: string) => ({ tokens: { accessToken } }) as unknown as SignInResult;

afterEach(() => vi.useRealTimers());

describe('refreshOnce', () => {
  it('asks the backend once for requests at the same time and shortly after', async () => {
    vi.useFakeTimers();
    const refresh = vi.fn(async () => result('new'));
    const [a, b] = await Promise.all([refreshOnce('one', refresh), refreshOnce('one', refresh)]);
    vi.advanceTimersByTime(29_000);
    const late = await refreshOnce('one', refresh);
    expect([a, b, late].map(({ tokens }) => tokens.accessToken)).toEqual(['new', 'new', 'new']);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('forgets the answer, so a stolen old token is still noticed later', async () => {
    vi.useFakeTimers();
    const refresh = vi.fn(async () => result('new'));
    await refreshOnce('two', refresh);
    vi.advanceTimersByTime(31_000);
    await refreshOnce('two', refresh);
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it('keeps sessions apart and tries again after a failure', async () => {
    const refresh = vi.fn(async (token: string) => result(token));
    refresh.mockRejectedValueOnce(new Error('down'));
    await expect(refreshOnce('three', refresh)).rejects.toThrow('down');
    expect((await refreshOnce('three', refresh)).tokens.accessToken).toBe('three');
    expect((await refreshOnce('four', refresh)).tokens.accessToken).toBe('four');
  });
});
