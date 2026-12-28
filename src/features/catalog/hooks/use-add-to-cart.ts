'use client';

import { toast } from '@kiranamart/ui-web';
import { useLocation } from '@/features/location/components/location-provider';
import { hasStore } from '@/lib/location/types';

export interface CartItem {
  /** Pack size. */
  sizeId: string;
  /** Null = our own store sells it. */
  listingId: string | null;
  /** The price on the button's card or page. The cart keeps it, so the customer hears when it changes. */
  pricePaise: number;
}

/**
 * The one place behind every "Add" button. Without a place we deliver to it asks for the location.
 * There is no cart yet: KAN-85 puts the item into it here, and turns Add into a counter.
 */
export function useAddToCart(): (item: CartItem) => void {
  const { location, openPickerToAdd } = useLocation();
  return (_item) => {
    if (!location || !hasStore(location.delivery)) {
      openPickerToAdd();
      return;
    }
    toast('The cart is not open yet. You can already look around the shop.');
  };
}
