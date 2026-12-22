// Mock address book (KAN-266) for local work and Playwright, in memory, same rules as qc-backend:
// ten addresses, exactly one default, only your own. Neha (98765 43210) starts with three.
import { ApiError, signInRequired } from '@/lib/api/errors';
import { mockAuthAdapter } from '@/lib/auth/adapters/mock';
import { mockDelivery } from '@/lib/location/delivery/mock';
import type { AddressBookAdapter, AddressInput, CustomerAddress } from '../types';

export const MOCK_ADDRESS_LIMIT = 10;

type Stored = Omit<CustomerAddress, 'delivery'>;

const NEHA: Stored[] = [
  {
    id: 'adr_mock_home',
    label: 'home',
    customLabel: null,
    house: '12, 2nd floor',
    buildingStreet: 'Lakeview Apartments',
    landmark: 'Opposite the park',
    area: 'Indiranagar',
    city: 'Bengaluru',
    pincode: '560038',
    point: { latitude: 12.9719, longitude: 77.6412 },
    receiverName: 'Neha Gupta',
    receiverPhone: '+919876543210',
    isDefault: true,
    lastUsedAt: '2026-12-20T10:00:00.000Z'
  },
  {
    id: 'adr_mock_work',
    label: 'work',
    customLabel: null,
    house: '4th floor',
    buildingStreet: 'Cedar House',
    landmark: null,
    area: 'Ulsoor',
    city: 'Bengaluru',
    pincode: '560008',
    point: { latitude: 12.9817, longitude: 77.6284 },
    receiverName: 'Neha Gupta',
    receiverPhone: '+919876543210',
    isDefault: false,
    lastUsedAt: '2026-12-18T10:00:00.000Z'
  },
  {
    id: 'adr_mock_mum',
    label: 'other',
    customLabel: "Mum's house",
    house: '8',
    buildingStreet: 'Temple Street',
    landmark: null,
    area: 'Devaraja Mohalla',
    city: 'Mysuru',
    pincode: '570001',
    point: { latitude: 12.3086, longitude: 76.6531 },
    receiverName: 'Meera Gupta',
    receiverPhone: '+919845012345',
    isDefault: false,
    lastUsedAt: null
  }
];

const seed = () => new Map<string, Stored[]>([['cus_mock_1', structuredClone(NEHA)]]);
const globalState = globalThis as unknown as { qcCustomerMockAddresses?: Map<string, Stored[]> };

/** Tests only. */
export function resetMockAddresses(): void {
  globalState.qcCustomerMockAddresses = seed();
}

async function bookOf(accessToken: string): Promise<Stored[]> {
  const customer = await mockAuthAdapter.me(accessToken);
  if (!customer) throw signInRequired();
  const books = (globalState.qcCustomerMockAddresses ??= seed());
  const book = books.get(customer.id) ?? [];
  books.set(customer.id, book);
  return book;
}

const usedAt = (a: Stored) => (a.lastUsedAt ? Date.parse(a.lastUsedAt) : 0);

/** The default first, then the last used, then the newest. */
function sort(book: Stored[]): void {
  book.sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || usedAt(b) - usedAt(a));
}

const withDelivery = (a: Stored): CustomerAddress => ({ ...a, delivery: mockDelivery(a.point) });

function find(book: Stored[], id: string): Stored {
  const address = book.find((a) => a.id === id);
  if (!address) throw new ApiError('NOT_FOUND', { message: 'The resource was not found.' });
  return address;
}

function setDefault(book: Stored[], address: Stored): void {
  for (const a of book) a.isDefault = a === address;
  sort(book);
}

export const mockAddressBook: AddressBookAdapter = {
  async list(token) {
    return { addresses: (await bookOf(token)).map(withDelivery), limit: MOCK_ADDRESS_LIMIT };
  },

  async create(token, input: AddressInput) {
    const book = await bookOf(token);
    if (book.length >= MOCK_ADDRESS_LIMIT) {
      throw new ApiError('ADDRESS_LIMIT_REACHED', {
        message: `You have ${MOCK_ADDRESS_LIMIT} saved addresses, the most we can keep. Delete one to add another.`
      });
    }
    const address = { ...input, id: `adr_mock_${crypto.randomUUID()}`, lastUsedAt: null };
    book.unshift(address);
    if (input.isDefault || book.length === 1) setDefault(book, address);
    else sort(book);
    return withDelivery(address);
  },

  async update(token, id, input) {
    const book = await bookOf(token);
    const address = find(book, id);
    const { isDefault, ...fields } = input;
    Object.assign(address, fields);
    if (isDefault) setDefault(book, address);
    return withDelivery(address);
  },

  async remove(token, id) {
    const book = await bookOf(token);
    const address = find(book, id);
    book.splice(book.indexOf(address), 1);
    if (address.isDefault && book[0]) setDefault(book, book[0]);
  },

  async makeDefault(token, id) {
    const book = await bookOf(token);
    const address = find(book, id);
    setDefault(book, address);
    return withDelivery(address);
  },

  async use(token, id) {
    const book = await bookOf(token);
    const address = find(book, id);
    address.lastUsedAt = new Date().toISOString();
    sort(book);
    return withDelivery(address);
  }
};
