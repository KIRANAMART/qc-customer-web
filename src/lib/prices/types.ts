// Prices for the shop pages (KAN-448). The shapes are the ones of the backend (KAN-444), taken from the
// generated client. Safe to import in the browser.
import type { components } from '@kiranamart/api-customer';
import type { GeoPoint } from '@/lib/location/types';

type Schemas = components['schemas'];

/** One pack size with the price of every seller, the default one first. */
export type PackSizePrices = Schemas['PackSizePricesResource'];
export type SellerPrice = Schemas['SellerPriceResource'];

/** All that a price block shows. The backend decides every number, also if "% off" may be shown. */
export type OfferPrice = Pick<
  SellerPrice,
  'price_paise' | 'mrp_paise' | 'off_percent' | 'lowest_price'
>;
export type LowestPrice = NonNullable<OfferPrice['lowest_price']>;

export interface PriceAdapter {
  /** At most 100 sizes. What nobody sells at the place is left out. */
  list(packSizeIds: string[], point: GeoPoint | null): Promise<PackSizePrices[]>;
}
