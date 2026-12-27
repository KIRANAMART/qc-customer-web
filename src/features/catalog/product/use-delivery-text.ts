import { useLocation } from '@/features/location/components/location-provider';
import { hasStore } from '@/lib/location/types';
import type { Offer, ShopPlace } from '@/lib/shop/types';
import { offerDelivery } from './offer-text';

/**
 * When it comes. A place that nobody delivers to sees the prices of another store, so the time of that
 * store would be a wrong promise there.
 */
export function useDeliveryText(place: ShopPlace): (offer: Offer) => string {
  const { location } = useLocation();
  if (location && !hasStore(location.delivery)) return () => 'No delivery to your address yet';
  return (offer) => offerDelivery(offer, place);
}
