import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOCATION_COOKIE } from '@/lib/location/cookies';
import type { ChosenLocation } from '@/lib/location/types';
import { POST as details } from './details/route';
import { POST as reverse } from './reverse/route';
import { POST as search } from './search/route';

let visitors = 0;
beforeEach(() => void visitors++);
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

/** Every test is another visitor: the limits count per IP address. */
const post = (body: unknown, cookie = '') =>
  new NextRequest('http://shop.test/api/places/x', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'http://shop.test',
      Host: 'shop.test',
      'X-Forwarded-For': `1.2.3.4, 10.0.0.${visitors}`,
      Cookie: cookie
    },
    body: JSON.stringify(body)
  });
const session = 'c56a4180-65aa-42ec-a945-5fd21dec0538';

describe('/api/places', () => {
  it('finds a place and opens it', async () => {
    const found = await (await search(post({ query: 'ulsoor', session }), {})).json();
    expect(found.places).toMatchObject([{ title: 'Ulsoor' }]);
    const opened = await details(post({ id: found.places[0].id, session }), {});
    expect(await opened.json()).toMatchObject({ place: { pincode: '560008' } });
  });

  it('refuses a session or id that could change the request to Google', async () => {
    expect((await search(post({ query: 'ulsoor' }), {})).status).toBe(422);
    expect((await details(post({ id: '../x?key=1', session }), {})).status).toBe(422);
    expect((await details(post({ id: 'p1', session: 'a&b' }), {})).status).toBe(422);
  });

  it('searches near the kept location', async () => {
    vi.stubEnv('MAP_PROVIDER', 'google');
    vi.stubEnv('GOOGLE_MAPS_SERVER_KEY', 'k');
    const fetchFn = vi.fn<typeof fetch>(async () => Response.json({}));
    vi.stubGlobal('fetch', fetchFn);
    const kept: ChosenLocation = {
      point: { latitude: 18.5, longitude: 73.8 },
      place: { area: 'Kothrud', city: 'Pune', pincode: '411038' },
      address: null,
      delivery: {
        serviceable: false,
        reason: 'outside',
        store: null,
        city: null,
        etaMinutes: null,
        nextOpeningAt: null,
        closureName: null
      },
      checkedAt: new Date().toISOString()
    };
    const cookie = `${LOCATION_COOKIE}=${encodeURIComponent(JSON.stringify(kept))}`;
    expect((await search(post({ query: 'mg road', session }, cookie), {})).status).toBe(200);
    const body = JSON.parse(String(fetchFn.mock.calls[0]![1]!.body));
    expect(body.locationBias.circle.center).toEqual(kept.point);
  });

  it('stops a browser that asks too often, by the address our own ingress saw', async () => {
    const ask = () => reverse(post({ latitude: 12.97, longitude: 77.64 }), {});
    const answers = await Promise.all(Array.from({ length: 60 }, ask));
    expect(answers.every((res) => res.status === 200)).toBe(true);
    const refused = await ask();
    expect(refused.status).toBe(429);
    expect(Number(refused.headers.get('Retry-After'))).toBeGreaterThan(0);
    visitors++;
    expect((await ask()).status).toBe(200);
  });
});
