'use client';

import { Button, Skeleton } from '@kiranamart/ui-web';
import { FormAlert } from '@/components/form-alert';
import { SheetHeading } from '@/components/responsive-sheet';
import type { Offer, ShopPlace } from '@/lib/shop/types';
import { useSeller } from '../api/use-seller';
import { Facts } from './facts';
import { broughtBy, offerDelivery } from './offer-text';

/** "About this seller": who the law says a customer buys from. */
export function SellerInfo({
  offer,
  vendorId,
  place,
  onBack
}: {
  offer: Offer;
  vendorId: string;
  place: ShopPlace;
  onBack?: () => void;
}) {
  const { data: seller, isPending, isError, refetch } = useSeller(vendorId);
  return (
    <>
      <SheetHeading onBack={onBack}>About this seller</SheetHeading>
      {isPending && (
        <div role='status' aria-label='Loading the seller' className='flex flex-col gap-3'>
          <Skeleton className='h-5 w-full' />
          <Skeleton className='h-5 w-full' />
          <Skeleton className='h-5 w-3/4' />
        </div>
      )}
      {isError && (
        <>
          <FormAlert>We couldn&apos;t load this seller.</FormAlert>
          <Button type='button' variant='outline' className='h-11' onClick={() => void refetch()}>
            Try again
          </Button>
        </>
      )}
      {seller && (
        <Facts
          facts={[
            ['Shop name', seller.shop_name],
            ['Business name', seller.legal_name],
            [
              'Address',
              `${seller.address.building_street}, ${seller.address.area} ${seller.address.pincode}`
            ],
            ['FSSAI licence', seller.fssai_number],
            ['Drug licence', seller.drug_licence_number],
            [
              'Customer care',
              [seller.contact.phone, seller.contact.email].filter(Boolean).join(', ')
            ],
            ['Delivery', `${offerDelivery(offer, place)}, ${broughtBy(offer)}`]
          ]}
        />
      )}
    </>
  );
}
