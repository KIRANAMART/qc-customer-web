import { describe, expect, it } from 'vitest';
import type { ChosenLocation, Delivery } from '@/lib/location/types';
import { notServiceableText } from './not-serviceable-text';

function at(delivery: Partial<Delivery>, city: string | null = 'Mysuru'): ChosenLocation {
  return {
    point: { latitude: 12, longitude: 76 },
    place: { area: 'Temple Street', city, pincode: '570001' },
    address: null,
    checkedAt: '2026-12-22T10:00:00.000Z',
    delivery: {
      serviceable: false,
      reason: 'outside',
      store: null,
      city: null,
      etaMinutes: null,
      nextOpeningAt: null,
      closureName: null,
      ...delivery
    }
  };
}

describe('notServiceableText', () => {
  it('explains each reason', () => {
    expect(
      notServiceableText(at({ city: { name: 'Bengaluru', expectedLaunchMonth: null } }))
    ).toEqual({
      title: "We don't deliver here yet",
      text: 'Bengaluru is open, but Temple Street is outside our delivery area for now.'
    });
    const pune = { name: 'Pune', expectedLaunchMonth: '2027-01' };
    expect(notServiceableText(at({ reason: 'coming_soon', city: pune })).text).toContain(
      'start in January 2027'
    );
    expect(
      notServiceableText(
        at({ reason: 'coming_soon', city: { ...pune, expectedLaunchMonth: null } })
      ).text
    ).toMatch(/^We are getting ready/);
    expect(notServiceableText(at({})).title).toBe('We are not in Mysuru yet');
    expect(notServiceableText(at({}, null)).title).toBe('We are not here yet');
  });
});
