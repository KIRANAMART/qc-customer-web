import { openingText } from '@/lib/location/delivery-text';
import type { Offer, ShopPlace } from '@/lib/shop/types';

/** "Delivery in 15 minutes", or when a closed store starts again. */
export function offerDelivery(offer: Offer, place: ShopPlace, now = new Date()): string {
  if (offer.open_now && offer.delivery_minutes !== null) {
    return `Delivery in ${offer.delivery_minutes} minutes`;
  }
  if (offer.from_our_store && place.next_opening_at) {
    return `Opens ${openingText(place.next_opening_at, now)}`;
  }
  return 'Closed right now';
}

/** Who brings it, for the list of sellers. */
export function broughtBy(offer: Offer): string {
  if (offer.vendor_id === null) return 'our own store';
  return offer.from_our_store ? 'brought by us' : 'own delivery';
}
