'use client';

import { useRef } from 'react';
import { BillSection } from '@/features/bill/components/bill-section';
import { FreeDeliveryBar } from '@/features/bill/components/free-delivery-bar';
import { CartCoupon } from '@/features/coupons/components/cart-coupon';
import { useLocation } from '@/features/location/components/location-provider';
import type { CartLineView, CartPage } from '@/lib/cart/types';
import { useCartReload } from '../hooks/cart-reload';
import { useContinue } from '../hooks/use-continue';
import { usePriceAnswer } from '../hooks/use-price-answer';
import { useReloadOnReturn } from '../hooks/use-reload-on-return';
import { useSeenOnce } from '../hooks/use-seen-once';
import { useTakeOut } from '../hooks/use-take-out';
import { CartLines } from './cart-lines';
import { ContinueButton } from './continue-button';
import { PriceNotice } from './price-notice';

/** The cart with items: what changed, items, free delivery, coupon, bill and the way on. */
export function CartContent({ lines, quote, coupon }: CartPage) {
  const items = useRef<HTMLDivElement>(null);
  const { reloading, reload } = useCartReload();
  const { location, changing } = useLocation();
  const loading = reloading || changing;
  const prices = usePriceAnswer(quote);
  const out = useTakeOut();
  const checkout = useContinue(quote);
  useReloadOnReturn(reload);
  useSeenOnce(quote);
  const locked = loading || prices.busy || out.busy || checkout.busy;
  const sellers = new Set(lines.map(({ sellerName }) => sellerName)).size;

  // The button that was tapped is gone after the change, so the focus goes to the items.
  const toItems = () => items.current?.focus();

  async function takeOut(line: CartLineView | undefined) {
    if (line && (await out.takeOut(line))) toItems();
  }

  async function acceptAndContinue() {
    if (await prices.answer('nothing')) await checkout.goOn();
  }

  return (
    <div className='flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,1fr)_380px] md:items-start md:gap-6'>
      <div ref={items} tabIndex={-1} className='flex min-w-0 flex-col gap-4 outline-none'>
        {quote?.notice && (
          <PriceNotice
            key={quote.stamp}
            notice={quote.notice}
            again={prices.again}
            busy={prices.busy}
            locked={locked}
            failed={prices.failed}
            onYes={() => void prices.answer('toast').then((done) => done && toItems())}
            onRemove={(id) => void takeOut(lines.find((line) => line.id === id))}
          />
        )}
        <CartLines
          lines={lines}
          loading={loading}
          locked={locked}
          onRemove={(line) => void takeOut(line)}
        />
      </div>
      {/* No box of its own on the phone, so the button sticks to the bottom from the first item on. */}
      <div className='contents min-w-0 flex-col gap-4 md:flex'>
        {quote?.freeDelivery && !loading && <FreeDeliveryBar goal={quote.freeDelivery} />}
        <CartCoupon coupon={coupon} itemTotalPaise={quote?.bill.itemTotalPaise ?? null} />
        <BillSection
          bill={quote?.bill ?? null}
          loading={loading}
          storeName={location === null ? quote?.storeName : null}
          deliveryNote={sellers > 1 ? 'One fee for the whole order' : null}
          onRetry={() => reload()}
        />
        <ContinueButton
          quote={quote}
          waiting={locked}
          onContinue={() => void acceptAndContinue()}
        />
      </div>
    </div>
  );
}
