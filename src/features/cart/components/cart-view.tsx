import { buttonVariants, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { ShopMessage } from '@/features/catalog/components/shop-message';
import { CartCoupon } from '@/features/coupons/components/cart-coupon';
import type { Cart } from '@/lib/cart/types';
import type { CouponInCart } from '@/lib/coupons/types';
import { CartBar } from './cart-bar';
import { CartBill } from './cart-bill';
import { CartLines } from './cart-lines';

function countOf({ lines }: Cart): string {
  const count = lines.reduce((sum, { quantity }) => sum + quantity, 0);
  return count === 1 ? '1 item' : `${count} items`;
}

/** The cart around the coupons (KAN-447). Items, bill and "Continue" are finished by KAN-448 and KAN-85. */
export function CartView({ cart, coupon }: { cart: Cart; coupon: CouponInCart }) {
  if (cart.lines.length === 0) {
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
      <CartBar count={countOf(cart)} />
      <div className='mx-auto flex max-w-6xl flex-col gap-4 p-4 sm:py-6'>
        <h1 className='text-2xl font-bold max-sm:sr-only'>Cart</h1>
        <div className='grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_380px] md:gap-6'>
          <CartLines lines={cart.lines} />
          <div className='flex min-w-0 flex-col gap-4'>
            <CartCoupon coupon={coupon} itemTotalPaise={cart.itemTotalPaise} />
            <CartBill itemTotalPaise={cart.itemTotalPaise} coupon={coupon} />
          </div>
        </div>
      </div>
    </>
  );
}
