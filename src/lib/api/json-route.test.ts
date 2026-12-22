import { NextRequest, NextResponse } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiError } from './errors';
import { actionRoute, jsonRoute } from './json-route';

const post = (body: unknown, origin = 'http://shop.test') =>
  new NextRequest('http://shop.test/api/x', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin, Host: 'shop.test' },
    body: JSON.stringify(body)
  });

afterEach(() => vi.restoreAllMocks());

describe('jsonRoute', () => {
  const route = jsonRoute(z.object({ n: z.number('Give a number') }), async ({ n }) =>
    NextResponse.json({ double: n * 2 })
  );

  it('passes a valid body on', async () => {
    expect(await (await route(post({ n: 2 }), {})).json()).toEqual({ double: 4 });
  });

  it('answers wrong fields with 422 and other sites with 403', async () => {
    const wrong = await route(post({ n: 'x' }), {});
    expect(wrong.status).toBe(422);
    expect(await wrong.json()).toMatchObject({ fields: { n: 'Give a number' } });
    expect((await route(post({ n: 2 }, 'https://evil.test'), {})).status).toBe(403);
  });

  it('keeps ApiError, hides anything else', async () => {
    const limited = actionRoute(async () => {
      throw new ApiError('RATE_LIMITED', { retryAfter: 60 });
    });
    const res = await limited(post({}), {});
    expect([res.status, res.headers.get('Retry-After')]).toEqual([429, '60']);

    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const broken = await actionRoute(async () => {
      throw new Error('secret detail');
    })(post({}), {});
    expect(broken.status).toBe(502);
    expect(await broken.text()).not.toContain('secret');
    expect(log).toHaveBeenCalled();
  });
});
