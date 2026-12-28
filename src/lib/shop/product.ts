import type { Offer, ProductPage, ShopProduct, SizeWithSellers } from './types';

/** From this on cards and lists say "% off MRP" (KAN-372). The product page says it from 1%. */
export const MIN_OFFER_PERCENT = 5;

/** The size a card shows. Undefined only for a product that is not sold here. */
export function shownSize<S extends { id: string }>(product: {
  shown_size_id: string | null;
  sizes: S[];
}): S | undefined {
  return product.sizes.find((size) => size.id === product.shown_size_id) ?? product.sizes[0];
}

/** "500 ml", "500 ml, Kesar" */
export const sizeText = (size: { label: string; detail: string | null }) =>
  size.detail ? `${size.label}, ${size.detail}` : size.label;

/** For ?size=: "5-kg", "500-ml-kesar". */
export const sizeSlug = (size: { label: string; detail: string | null }) =>
  sizeText(size)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export function sizeFromSlug(page: ProductPage, slug: string | null): SizeWithSellers | undefined {
  return page.sizes.find((size) => sizeSlug(size) === slug) ?? shownSize(page);
}

/** The seller from ?seller= if it still sells this size, else the default one. */
export function chosenOffer(size: SizeWithSellers, vendorId: string | null): Offer {
  return (
    (vendorId && size.sellers.find((offer) => offer.vendor_id === vendorId)) ||
    // Our own store has no vendor id.
    (vendorId === OUR_STORE && size.sellers.find((offer) => offer.vendor_id === null)) ||
    size.seller
  );
}

/** ?seller= for our own store, when a vendor is the default. */
export const OUR_STORE = 'our-store';
export const sellerKey = (offer: Offer) => offer.vendor_id ?? OUR_STORE;

/** Our own store is only called by its area ("Indiranagar"). */
export const sellerName = (offer: Offer) =>
  offer.vendor_id === null ? `KiranaMart ${offer.name}` : offer.name;

export const FOOD_TYPES: Record<string, string> = {
  veg: 'Vegetarian',
  non_veg: 'Non-vegetarian'
};

/** Only a vendor that brings it itself is named on a card: "Sharma Stores, 45 min". */
export function vendorLine(product: ShopProduct): string | null {
  const offer = shownSize(product)?.seller;
  if (!offer || offer.from_our_store) return null;
  return offer.delivery_minutes ? `${offer.name}, ${offer.delivery_minutes} min` : offer.name;
}
