'use client';

import { useSearchParams } from 'next/navigation';
import { chosenOffer, sellerKey, sizeFromSlug, sizeSlug } from '@/lib/shop/product';
import type { Offer, ProductPage, SizeWithSellers } from '@/lib/shop/types';

const write = (next: URLSearchParams) =>
  window.history.replaceState(null, '', `${window.location.pathname}?${next}`);

/**
 * Size and seller live in the address (?size=5-kg&seller=…), so a shared link opens the same choice.
 * All sizes and sellers are already here, so nothing is loaded and Back leaves the page.
 */
export function useProductChoice(product: ProductPage) {
  const params = useSearchParams();
  const size = sizeFromSlug(product, params.get('size'));
  const offer = size && chosenOffer(size, params.get('seller'));

  const chooseSize = (next: SizeWithSellers) => {
    const query = new URLSearchParams(params);
    query.set('size', sizeSlug(next));
    write(query);
  };
  const chooseSeller = (next: Offer) => {
    const query = new URLSearchParams(params);
    if (size) query.set('size', sizeSlug(size));
    query.set('seller', sellerKey(next));
    write(query);
  };
  return { size, offer, chooseSize, chooseSeller };
}
