'use client';

import { Button } from '@kiranamart/ui-web';
import { useState } from 'react';
import { Icons } from '@/components/icons';
import { ResponsiveSheet } from '@/components/responsive-sheet';
import { rupees } from '@/lib/shop/money';
import { sellerKey, sellerName } from '@/lib/shop/product';
import type { Offer, ShopPlace, SizeWithSellers } from '@/lib/shop/types';
import { SellerInfo } from './seller-info';
import { SellersList } from './sellers-list';
import { useDeliveryText } from './use-delivery-text';

type View = { kind: 'sellers' } | { kind: 'info'; offer: Offer; fromList: boolean };

/** When it comes, who sells it, and the other sellers of this size. */
export function SellerCard({
  size,
  offer,
  place,
  onChoose
}: {
  size: SizeWithSellers;
  offer: Offer;
  place: ShopPlace;
  onChoose: (offer: Offer) => void;
}) {
  const deliveryText = useDeliveryText(place);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>({ kind: 'sellers' });
  const others = size.sellers.filter((other) => sellerKey(other) !== sellerKey(offer));
  const cheapest = Math.min(...others.flatMap(({ price }) => price?.price_paise ?? []));
  const show = (next: View) => {
    setView(next);
    setOpen(true);
  };

  return (
    <section aria-label='Delivery and seller' className='flex flex-col rounded-xl border px-3.5'>
      <div className='flex flex-col gap-0.5 py-3'>
        <p className='flex items-center gap-2 font-semibold' suppressHydrationWarning>
          <Icons.clock className='text-primary' />
          {deliveryText(offer)}
        </p>
        <p className='text-muted-foreground text-sm'>
          Sold by{' '}
          {offer.vendor_id === null ? (
            <span className='text-foreground'>{sellerName(offer)}</span>
          ) : (
            <Button
              type='button'
              variant='link'
              className='h-auto min-h-6 p-0 whitespace-normal underline'
              aria-haspopup='dialog'
              onClick={() => show({ kind: 'info', offer, fromList: false })}
            >
              {sellerName(offer)}
            </Button>
          )}
        </p>
      </div>
      {others.length > 0 && (
        <button
          type='button'
          aria-haspopup='dialog'
          className='text-primary focus-visible:ring-ring/50 flex min-h-12 items-center justify-between rounded border-t text-left text-sm font-semibold outline-none focus-visible:ring-3'
          onClick={() => show({ kind: 'sellers' })}
        >
          {others.length} more {others.length === 1 ? 'seller' : 'sellers'}
          {Number.isFinite(cheapest) && ` from ${rupees(cheapest)}`}
          <Icons.next className='size-4' />
        </button>
      )}
      <ResponsiveSheet open={open} onOpenChange={setOpen} className='sm:max-w-[480px]'>
        {view.kind === 'info' && view.offer.vendor_id !== null ? (
          <SellerInfo
            offer={view.offer}
            vendorId={view.offer.vendor_id}
            place={place}
            onBack={view.fromList ? () => setView({ kind: 'sellers' }) : undefined}
          />
        ) : (
          <SellersList
            size={size}
            chosen={offer}
            place={place}
            onChoose={(next) => {
              setOpen(false);
              onChoose(next);
            }}
            onAbout={(about) => setView({ kind: 'info', offer: about, fromList: true })}
          />
        )}
      </ResponsiveSheet>
    </section>
  );
}
