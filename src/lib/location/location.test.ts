import { describe, expect, it } from 'vitest';
import { parseLocation, parseNotified } from './cookies';
import { createLaravelDeliveryChecker } from './delivery/laravel';
import { mockDelivery } from './delivery/mock';
import { deliveryHeadline, launchMonthText, openingText } from './delivery-text';
import { needsRecheck } from './freshness';
import type { ChosenLocation, Delivery } from './types';

const INDIRANAGAR = { latitude: 12.9719, longitude: 77.6412 };
const open: Delivery = {
  serviceable: true,
  reason: null,
  store: { id: 's1', name: 'Indiranagar' },
  city: { name: 'Bengaluru', expectedLaunchMonth: null },
  etaMinutes: 15,
  nextOpeningAt: null,
  closureName: null
};
const location: ChosenLocation = {
  point: INDIRANAGAR,
  place: { area: 'Indiranagar', city: 'Bengaluru', pincode: '560038' },
  address: null,
  delivery: open,
  checkedAt: '2026-12-22T10:00:00.000Z'
};

describe('delivery text', () => {
  // 10:00 UTC is 15:30 in India.
  const now = new Date('2026-12-22T10:00:00Z');

  it('says the opening time in Indian time', () => {
    expect(openingText('2026-12-22T14:30:00Z', now)).toBe('at 20:00');
    expect(openingText('2026-12-23T00:30:00Z', now)).toBe('tomorrow at 06:00');
    expect(openingText('2026-12-26T00:30:00Z', now)).toMatch(/^on Sat,? 26 Dec at 06:00$/);
    // 01:00 in India on the 23rd is still the 22nd in UTC.
    expect(openingText('2026-12-23T00:30:00Z', new Date('2026-12-22T19:30:00Z'))).toBe('at 06:00');
  });

  it('has one headline per state', () => {
    const closed: Delivery = { ...open, serviceable: false, reason: 'closed', etaMinutes: null };
    expect(deliveryHeadline(open, now)).toBe('Delivery in 15 minutes');
    expect(deliveryHeadline({ ...closed, nextOpeningAt: '2026-12-23T00:30:00Z' }, now)).toBe(
      'Opens tomorrow at 06:00'
    );
    expect(deliveryHeadline(closed, now)).toBe('Closed right now');
    expect(deliveryHeadline({ ...closed, reason: 'coming_soon' })).toBe('Coming soon');
    expect(deliveryHeadline({ ...closed, reason: 'outside' })).toBe('Not delivering here yet');
    expect(launchMonthText('2027-01')).toBe('January 2027');
  });
});

describe('location cookie', () => {
  it('reads what was written and refuses anything else', () => {
    expect(parseLocation(JSON.stringify(location))).toEqual(location);
    expect(parseLocation(undefined)).toBeNull();
    expect(parseLocation('{broken')).toBeNull();
    expect(
      parseLocation(JSON.stringify({ ...location, point: { latitude: 500, longitude: 0 } }))
    ).toBeNull();
  });

  it('keeps five decimals of the position', () => {
    const exact = { ...location, point: { latitude: 12.971912345, longitude: 77.6 } };
    expect(parseLocation(JSON.stringify(exact))?.point.latitude).toBe(12.97191);
  });

  it('reads only pincodes from the notify cookie', () => {
    expect(parseNotified('562110.x.411045')).toEqual(['562110', '411045']);
    expect(parseNotified(undefined)).toEqual([]);
  });

  it('is checked again after 10 minutes, or once the store should have opened', () => {
    const at = (minutes: number) => Date.parse(location.checkedAt) + minutes * 60_000;
    expect(needsRecheck(location, at(9))).toBe(false);
    expect(needsRecheck(location, at(11))).toBe(true);
    const opensSoon = {
      ...location,
      delivery: { ...open, nextOpeningAt: '2026-12-22T10:05:00.000Z' }
    };
    expect(needsRecheck(opensSoon, at(4))).toBe(false);
    expect(needsRecheck(opensSoon, at(6))).toBe(true);
  });
});

describe('delivery check', () => {
  it('asks the backend and maps the answer', async () => {
    const calls: Request[] = [];
    const checker = createLaravelDeliveryChecker({
      forwardedHeaders: async () => ({ 'X-Forwarded-For': '203.0.113.7' }),
      fetch: async (request) => {
        calls.push(request);
        return Response.json({
          data: {
            serviceable: false,
            reason: 'closed',
            store: { id: 's1', name: 'Baner', open_now: false },
            city: { id: 'c1', name: 'Pune', expected_launch_month: null },
            eta_minutes: null,
            next_opening_at: '2026-12-23T06:00:00+05:30',
            closure_name: 'Diwali'
          }
        });
      }
    });
    expect(await checker.check(INDIRANAGAR)).toEqual({
      serviceable: false,
      reason: 'closed',
      store: { id: 's1', name: 'Baner' },
      city: { name: 'Pune', expectedLaunchMonth: null },
      etaMinutes: null,
      nextOpeningAt: '2026-12-23T00:30:00.000Z',
      closureName: 'Diwali'
    });
    expect(calls[0]!.url).toBe('http://localhost:8001/customer/v1/stores/serviceability/check');
    expect(await calls[0]!.json()).toEqual(INDIRANAGAR);
    expect(calls[0]!.headers.get('x-forwarded-for')).toBe('203.0.113.7');
  });

  it('turns an unreachable backend and a 5xx into SERVER_ERROR', async () => {
    const forwardedHeaders = async () => ({});
    const down = createLaravelDeliveryChecker({
      forwardedHeaders,
      fetch: () => Promise.reject(new TypeError('fetch failed'))
    });
    await expect(down.check(INDIRANAGAR)).rejects.toMatchObject({ code: 'SERVER_ERROR' });
    const broken = createLaravelDeliveryChecker({
      forwardedHeaders,
      fetch: async () => Response.json({ code: 'BOOM', request_id: 'req_1' }, { status: 500 })
    });
    await expect(broken.check(INDIRANAGAR)).rejects.toMatchObject({
      code: 'SERVER_ERROR',
      requestId: 'req_1'
    });
  });

  it('the mock has every state', () => {
    expect(mockDelivery(INDIRANAGAR).serviceable).toBe(true);
    expect(mockDelivery({ latitude: 12.9352, longitude: 77.6245 }).reason).toBe('closed');
    expect(mockDelivery({ latitude: 13.2473, longitude: 77.7085 })).toMatchObject({
      reason: 'outside',
      city: { name: 'Bengaluru' }
    });
    expect(mockDelivery({ latitude: 18.559, longitude: 73.7868 }).reason).toBe('coming_soon');
    expect(mockDelivery({ latitude: 12.3086, longitude: 76.6531 })).toMatchObject({
      reason: 'outside',
      city: null
    });
  });
});
