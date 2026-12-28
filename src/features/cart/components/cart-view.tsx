import { buttonVariants, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { ShopMessage } from '@/features/catalog/components/shop-message';
import type { CartPage } from '@/lib/cart/types';
import { CartReloadProvider } from '../hooks/cart-reload';
import { CartBar } from './cart-bar';
import { CartContent } from './cart-content';

function countOf({ lines }: CartPage): string {
  const count = lines.reduce((sum, { quantity }) => sum + quantity, 0);
  return count === 1 ? '1 item' : `${count} items`;
}

/** The cart with its bill (KAN-448) and coupon (KAN-447). Counters and the checkout come with KAN-85. */
export function CartView(page: CartPage) {
  if (page.lines.length === 0) {
    return (
      <>
        <CartBar count='' />
        <ShopMessage
          title='Your cart is empty'
          action={
            <Link href='/' className={cn(buttonVariants(), 'h-11 px-6')}>
              Look around the shop
            </Link>
          }
        >
          What you add shows up here.
        </ShopMessage>
      </>
    );
  }
  return (
    <>
      <CartBar count={countOf(page)} />
      <div className='mx-auto flex max-w-6xl flex-col gap-4 p-4 sm:py-6'>
        <h1 className='text-2xl font-bold max-sm:sr-only'>Cart</h1>
        <CartReloadProvider>
          <CartContent {...page} />
        </CartReloadProvider>
      </div>
    </>
  );
}
