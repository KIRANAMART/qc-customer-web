import { beforeEach, describe, expect, it } from 'vitest';
import { mockAuthAdapter, resetMockAuth } from '@/lib/auth/adapters/mock';
import { createLaravelAddressBook } from './adapters/laravel';
import { mockAddressBook, resetMockAddresses } from './adapters/mock';
import { addressLine, addressName } from './address-text';
import { locationOf, preferredAddress } from './chosen-address';
import type { AddressInput } from './types';

const input: AddressInput = {
  label: 'other',
  customLabel: 'Gym',
  house: '4',
  buildingStreet: 'Fit House',
  landmark: null,
  area: 'Ulsoor',
  city: 'Bengaluru',
  pincode: '560008',
  point: { latitude: 12.9817, longitude: 77.6284 },
  receiverName: 'Neha Gupta',
  receiverPhone: '+919876543210',
  isDefault: false
};

describe('mock address book', () => {
  let neha: string;
  beforeEach(async () => {
    resetMockAuth();
    resetMockAddresses();
    neha = (await mockAuthAdapter.login('neha@example.com', 'Password1')).tokens.accessToken;
  });
  const names = async () => (await mockAddressBook.list(neha)).addresses.map(addressName);

  it('keeps exactly one default, and the last used one takes over', async () => {
    expect(await names()).toEqual(['Home', 'Work', "Mum's house"]);
    await mockAddressBook.makeDefault(neha, 'adr_mock_mum');
    await mockAddressBook.remove(neha, 'adr_mock_mum');
    const { addresses } = await mockAddressBook.list(neha);
    expect(addresses.filter((a) => a.isDefault).map(addressName)).toEqual(['Home']);
  });

  it('stops at ten and hides the addresses of others', async () => {
    for (let i = 0; i < 7; i++) await mockAddressBook.create(neha, input);
    await expect(mockAddressBook.create(neha, input)).rejects.toMatchObject({
      code: 'ADDRESS_LIMIT_REACHED'
    });
    await mockAuthAdapter.requestOtp('+917000000001');
    const other = await mockAuthAdapter.verifyOtp('+917000000001', '123456');
    const token = other.tokens.accessToken;
    await expect(mockAddressBook.use(token, 'adr_mock_home')).rejects.toMatchObject({
      code: 'NOT_FOUND'
    });
    expect((await mockAddressBook.create(token, input)).isDefault).toBe(true);
    await expect(mockAddressBook.list('nobody')).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
  });

  it('restores the last used address, else the default one', async () => {
    await mockAddressBook.use(neha, 'adr_mock_work');
    const { addresses } = await mockAddressBook.list(neha);
    expect(addressName(preferredAddress(addresses)!)).toBe('Work');
    const never = addresses.map((a) => ({ ...a, lastUsedAt: null }));
    expect(addressName(preferredAddress(never)!)).toBe('Home');
    expect(preferredAddress([])).toBeNull();
    expect(locationOf(addresses[0]!, 'c1')).toMatchObject({
      address: { id: 'adr_mock_home', name: 'Home', customerId: 'c1' },
      place: { area: 'Indiranagar', pincode: '560038' }
    });
  });

  it('writes one line', () => {
    expect(addressLine(input)).toBe('4, Fit House, Ulsoor, Bengaluru 560008');
    expect(addressLine({ ...input, city: null })).toBe('4, Fit House, Ulsoor, 560008');
  });
});

describe('laravel address book', () => {
  const resource = {
    id: 'a1',
    label: 'other',
    custom_label: 'Gym',
    house: '4',
    building_street: 'Fit House',
    landmark: null,
    area: 'Ulsoor',
    city: 'Bengaluru',
    pincode: '560008',
    latitude: 12.9817,
    longitude: 77.6284,
    receiver_name: 'Neha Gupta',
    receiver_phone: '+919876543210',
    is_default: false,
    last_used_at: null,
    delivery: {
      serviceable: true,
      reason: null,
      store: null,
      city: null,
      eta_minutes: 15,
      next_opening_at: null,
      closure_name: null
    }
  };

  function backend(status: number, body: unknown) {
    const calls: Request[] = [];
    const book = createLaravelAddressBook({
      forwardedHeaders: async () => ({}),
      fetch: async (request) => {
        calls.push(request);
        return new Response(status === 204 ? null : JSON.stringify(body), {
          status,
          headers: status === 204 ? {} : { 'Content-Type': 'application/json' }
        });
      }
    });
    return { book, calls };
  }

  it('sends every field with the token and maps the answer', async () => {
    const { book, calls } = backend(200, { data: resource });
    expect(await book.update('qcca_x', 'a1', input)).toMatchObject({ ...input, id: 'a1' });
    const [call] = calls;
    expect(call!.method).toBe('PATCH');
    expect(call!.url).toBe('http://localhost:8001/customer/v1/addresses/a1');
    expect(call!.headers.get('authorization')).toBe('Bearer qcca_x');
    const { id: _id, last_used_at: _used, delivery: _delivery, ...sent } = resource;
    expect(await call!.json()).toEqual(sent);
  });

  it('list, delete, default and use call their own endpoints', async () => {
    const list = backend(200, { data: [resource], meta: { limit: 10 } });
    expect(await list.book.list('t')).toMatchObject({ limit: 10, addresses: [{ id: 'a1' }] });
    const gone = backend(204, null);
    await gone.book.remove('t', 'a1');
    expect(gone.calls[0]!.method).toBe('DELETE');
    const one = backend(200, { data: resource });
    await one.book.makeDefault('t', 'a1');
    await one.book.use('t', 'a1');
    expect(one.calls.map((c) => new URL(c.url).pathname)).toEqual([
      '/customer/v1/addresses/a1/make-default',
      '/customer/v1/addresses/a1/use'
    ]);
  });

  it('puts backend messages on our form fields', async () => {
    const { book } = backend(400, {
      code: 'VALIDATION_FAILED',
      errors: [{ field: 'receiver_phone', message: 'Not a mobile.' }]
    });
    await expect(book.create('t', input)).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      fields: { receiverPhone: 'Not a mobile.' }
    });
    const full = backend(409, { code: 'ADDRESS_LIMIT_REACHED', detail: 'Too many.' });
    await expect(full.book.create('t', input)).rejects.toMatchObject({
      code: 'ADDRESS_LIMIT_REACHED',
      message: 'Too many.'
    });
  });
});
