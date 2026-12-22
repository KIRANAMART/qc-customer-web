import { describe, expect, it } from 'vitest';
import { mockAuthAdapter } from '@/lib/auth/adapters/mock';
import { NOTIFY_CONSENT } from './consent';
import { createLaravelServiceRequests } from './laravel';
import { mockServiceRequests } from './mock';

const input = {
  phone: '+919876543210',
  point: { latitude: 13.2473, longitude: 77.7085 },
  area: 'Devanahalli',
  city: 'Bengaluru Rural',
  pincode: '562110',
  consentText: NOTIFY_CONSENT
};

describe('notify me', () => {
  it('sends the place and the exact consent text', async () => {
    const calls: Request[] = [];
    const requests = createLaravelServiceRequests({
      forwardedHeaders: async () => ({}),
      fetch: async (request) => {
        calls.push(request);
        return Response.json({ data: { already_requested: false } });
      }
    });
    expect(await requests.create(input, null)).toEqual({ alreadyRequested: false });
    expect(calls[0]!.headers.get('authorization')).toBeNull();
    expect(await calls[0]!.json()).toEqual({
      phone: '+919876543210',
      latitude: 13.2473,
      longitude: 77.7085,
      area: 'Devanahalli',
      city: 'Bengaluru Rural',
      pincode: '562110',
      consent_text: NOTIFY_CONSENT
    });
    await requests.create(input, 'qcca_x');
    expect(calls[1]!.headers.get('authorization')).toBe('Bearer qcca_x');
  });

  it('mock: "already on the list" only for the own number of a signed-in customer', async () => {
    const { tokens } = await mockAuthAdapter.login('neha@example.com', 'Password1');
    await mockServiceRequests.create(input, null);
    expect(await mockServiceRequests.create(input, null)).toEqual({ alreadyRequested: false });
    expect(await mockServiceRequests.create(input, tokens.accessToken)).toEqual({
      alreadyRequested: true
    });
    await expect(
      mockServiceRequests.create(
        { ...input, point: { latitude: 12.9719, longitude: 77.6412 } },
        null
      )
    ).rejects.toMatchObject({ code: 'PLACE_ALREADY_SERVED' });
  });
});
