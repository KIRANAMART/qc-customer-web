import type { Delivery, GeoPoint } from '@/lib/location/types';

// Saved addresses of a customer (KAN-266, backend KAN-262). Safe to import in the browser.

export type AddressLabel = 'home' | 'work' | 'other';

export interface AddressInput {
  label: AddressLabel;
  /** Name for label `other`, else null. */
  customLabel: string | null;
  house: string;
  buildingStreet: string;
  landmark: string | null;
  /** Area, city and pincode come from the pin. */
  area: string;
  city: string | null;
  pincode: string;
  point: GeoPoint;
  receiverName: string;
  /** +91XXXXXXXXXX */
  receiverPhone: string;
  /** True makes it the default; false changes nothing. */
  isDefault: boolean;
}

export interface CustomerAddress extends AddressInput {
  id: string;
  lastUsedAt: string | null;
  /** Checked when the list was read. */
  delivery: Delivery;
}

export interface AddressList {
  /** The default first, then the last used. */
  addresses: CustomerAddress[];
  limit: number;
}

/**
 * `mock` or `laravel` (/customer/v1/addresses). The access token decides whose addresses these are;
 * an address of someone else answers NOT_FOUND. Methods throw ApiError.
 */
export interface AddressBookAdapter {
  list(accessToken: string): Promise<AddressList>;
  create(accessToken: string, input: AddressInput): Promise<CustomerAddress>;
  update(accessToken: string, id: string, input: AddressInput): Promise<CustomerAddress>;
  remove(accessToken: string, id: string): Promise<void>;
  makeDefault(accessToken: string, id: string): Promise<CustomerAddress>;
  /** Remembers that it was chosen: the last used address is the location on a new device. */
  use(accessToken: string, id: string): Promise<CustomerAddress>;
}
