import { Button, cn } from '@kiranamart/ui-web';
import { SheetHeading } from '@/components/responsive-sheet';
import type { OfferPrice } from '@/lib/prices/types';
import { MIN_OFFER_PERCENT, sellerKey, sellerName, sizeText } from '@/lib/shop/product';
import type { Offer, ShopPlace, SizeWithSellers } from '@/lib/shop/types';
import { Price } from '../components/price';
import { broughtBy } from './offer-text';
import { useDeliveryText } from './use-delivery-text';

/** All sellers of one size, in the order of the backend: can sell now, fastest, cheapest. */
export function SellersList({
  size,
  chosen,
  place,
  onChoose,
  onAbout
}: {
  size: SizeWithSellers;
  chosen: Offer;
  place: ShopPlace;
  onChoose: (offer: Offer) => void;
  onAbout: (offer: Offer) => void;
}) {
  const deliveryText = useDeliveryText(place);
  return (
    <>
      <SheetHeading>
        {size.sellers.length} sellers for {sizeText(size)}
      </SheetHeading>
      <ul className='divide-y border-t'>
        {size.sellers.map((offer) => {
          const name = sellerName(offer);
          const isChosen = sellerKey(offer) === sellerKey(chosen);
          return (
            <li key={sellerKey(offer)} className='flex items-center gap-3 py-3'>
              <div className='min-w-0 flex-1 text-sm'>
                {offer.vendor_id === null ? (
                  <p className='font-semibold'>{name}</p>
                ) : (
                  <Button
                    type='button'
                    variant='link'
                    className='h-auto min-h-6 justify-start p-0 text-left font-semibold whitespace-normal underline'
                    onClick={() => onAbout(offer)}
                  >
                    <span className='sr-only'>About</span> {name}
                  </Button>
                )}
                <p className='text-muted-foreground'>
                  {deliveryText(offer)}, {broughtBy(offer)}
                </p>
                {offer.price ? (
                  <SellerPrice price={offer.price} />
                ) : (
                  <p className='text-muted-foreground'>Price could not be loaded</p>
                )}
              </div>
              <Button
                type='button'
                variant='outline'
                className={cn('h-11 w-24 sm:h-10', isChosen && 'bg-muted')}
                disabled={isChosen}
                onClick={() => onChoose(offer)}
              >
                {isChosen ? 'Chosen' : 'Choose'} <span className='sr-only'>{name}</span>
              </Button>
            </li>
          );
        })}
      </ul>
      <p className='text-muted-foreground text-xs'>
        Fastest first, then cheapest. Items from different sellers arrive separately.
      </p>
    </>
  );
}

/** Each seller has its own lowest price. */
function SellerPrice({ price }: { price: OfferPrice }) {
  const off = price.off_percent;
  return (
    <>
      <Price price={price} className='pt-0.5' />
      {off !== null && off >= MIN_OFFER_PERCENT && (
        <p className='text-muted-foreground'>{off}% off MRP</p>
      )}
    </>
  );
}
