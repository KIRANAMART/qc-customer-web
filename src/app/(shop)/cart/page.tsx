import type { Metadata } from 'next';
import { getSiteConfig } from '@/config/site';
import { CartView } from '@/features/cart/components/cart-view';
import { loadCartPage } from '@/lib/cart/load';
import { buildMetadata } from '@/lib/seo/build-metadata';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata(getSiteConfig(), { title: 'Cart', path: '/cart', noindex: true });
}

export default async function CartPage() {
  return <CartView {...await loadCartPage()} />;
}
