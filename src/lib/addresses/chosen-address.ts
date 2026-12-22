import type { ChosenLocation } from '@/lib/location/types';
import { addressName } from './address-text';
import type { CustomerAddress } from './types';

/** A saved address as the delivery location. */
export function locationOf(address: CustomerAddress, customerId: string): ChosenLocation {
  return {
    point: address.point,
    place: { area: address.area, city: address.city, pincode: address.pincode },
    address: { id: address.id, name: addressName(address), customerId },
    delivery: address.delivery,
    checkedAt: new Date().toISOString()
  };
}

/** Location on a new device: the last used address, else the default one (STR-W4). */
export function preferredAddress(addresses: CustomerAddress[]): CustomerAddress | null {
  const used = addresses
    .filter((a) => a.lastUsedAt)
    .toSorted((a, b) => Date.parse(b.lastUsedAt!) - Date.parse(a.lastUsedAt!));
  return used[0] ?? addresses.find((a) => a.isDefault) ?? null;
}
