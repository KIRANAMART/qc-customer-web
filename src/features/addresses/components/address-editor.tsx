'use client';

import { Button, toast } from '@kiranamart/ui-web';
import { useState } from 'react';
import { FormAlert } from '@/components/form-alert';
import { SheetHeading } from '@/components/responsive-sheet';
import { useCustomer } from '@/features/auth/components/customer-provider';
import { useLocation } from '@/features/location/components/location-provider';
import { PinStep } from '@/features/location/components/pin-step';
import { PlaceFinder } from '@/features/location/components/place-finder';
import { useMap } from '@/features/maps/map-provider';
import type { PinnedPlace, PinStart } from '@/features/location/hooks/use-pinned-place';
import { addressName } from '@/lib/addresses/address-text';
import type { CustomerAddress } from '@/lib/addresses/types';
import { formatMobileInput } from '@/lib/phone/indian-mobile';
import { hasStore } from '@/lib/location/types';
import { useCreateAddress } from '../api/use-create-address';
import { useUpdateAddress } from '../api/use-update-address';
import type { AddressFormValues } from '../schemas/address';
import { AddressForm, type AddressPlace } from './address-form';

const phoneInput = (phone: string | null | undefined) =>
  formatMobileInput((phone ?? '').replace(/^\+91/, ''));

/**
 * Add or edit an address (STR-W4.2): the pin first, then the details. One editor for the account
 * page, the location picker and later checkout. Needs a ResponsiveSheet around it.
 */
export function AddressEditor({
  address,
  isFirst,
  onBack,
  onSaved
}: {
  /** Null adds a new one. */
  address: CustomerAddress | null;
  /** The first address becomes the default by itself. */
  isFirst: boolean;
  /** Leaves the editor from its first step; without it only the close button does. */
  onBack?: () => void;
  onSaved: (address: CustomerAddress) => void;
}) {
  const customer = useCustomer();
  const { adapter } = useMap();
  const { location } = useLocation();
  const create = useCreateAddress();
  const update = useUpdateAddress();

  const [place, setPlace] = useState<AddressPlace | null>(
    address && {
      point: address.point,
      area: address.area,
      city: address.city,
      pincode: address.pincode,
      served: hasStore(address.delivery)
    }
  );
  const [picking, setPicking] = useState(address === null);
  // The map opens at the address, else at the location in the header, else after a search.
  const [start, setStart] = useState<PinStart | null>(() => {
    const from = address
      ? { point: address.point, place: address }
      : location && { point: location.point, place: location.place };
    if (!from) return null;
    const { area, city, pincode } = from.place;
    return {
      point: from.point,
      place: { area, city, pincode },
      kind: 'building',
      accuracyMetres: null
    };
  });

  const [initial] = useState<AddressFormValues>(() =>
    address
      ? {
          label: address.label,
          customLabel: address.customLabel ?? '',
          house: address.house,
          buildingStreet: address.buildingStreet,
          landmark: address.landmark ?? '',
          receiverName: address.receiverName,
          receiverPhone: phoneInput(address.receiverPhone),
          isDefault: address.isDefault
        }
      : {
          label: 'home',
          customLabel: '',
          house: '',
          buildingStreet: '',
          landmark: '',
          receiverName: customer?.name ?? '',
          receiverPhone: phoneInput(customer?.phone),
          isDefault: isFirst
        }
  );

  async function save(values: AddressFormValues) {
    if (!place) return;
    const { served: _served, ...pin } = place;
    const body = { ...values, ...pin };
    const { address: saved } = address
      ? await update.mutateAsync({ id: address.id, body })
      : await create.mutateAsync(body);
    toast.success(address ? 'Address updated' : 'Address saved');
    onSaved(saved);
  }

  const pinBack = place ? () => setPicking(false) : onBack;

  return (
    <>
      {picking && (
        <>
          <SheetHeading onBack={pinBack}>Where is it?</SheetHeading>
          <PlaceFinder
            key={start ? `${start.point.latitude},${start.point.longitude}` : 'none'}
            onFound={setStart}
            // The map has its own button for the current location.
            offerDetect={!start || !adapter}
          />
          {start && (
            <PinStep
              key={`${start.point.latitude},${start.point.longitude}`}
              start={start}
              unservedText='You can save it for later, but not order to it.'
              renderActions={(pinned) => (
                <UsePlaceButton
                  pinned={pinned}
                  onUse={(next) => {
                    setPlace(next);
                    // "Change pin" opens the map where the pin was left.
                    setStart({
                      point: next.point,
                      place: { area: next.area, city: next.city, pincode: next.pincode },
                      kind: 'building',
                      accuracyMetres: null
                    });
                    setPicking(false);
                  }}
                />
              )}
            />
          )}
        </>
      )}
      {place && (
        // Stays mounted behind the map, so nothing typed is lost by "Change pin".
        <div className={picking ? 'hidden' : 'contents'}>
          {!picking && (
            <SheetHeading onBack={address ? onBack : () => setPicking(true)}>
              {address ? `Edit ${addressName(address)}` : 'Add address'}
            </SheetHeading>
          )}
          <AddressForm
            initial={initial}
            place={place}
            placeChanged={address !== null && place.point !== address.point}
            isNew={address === null}
            alwaysDefault={isFirst || (address?.isDefault ?? false)}
            onChangePin={() => setPicking(true)}
            onSave={save}
          />
        </div>
      )}
    </>
  );
}

function UsePlaceButton({
  pinned,
  onUse
}: {
  pinned: PinnedPlace | null;
  onUse: (place: AddressPlace) => void;
}) {
  const place = pinned?.place;
  const pincode = place?.pincode;
  return (
    <>
      {pinned && !pincode && (
        <FormAlert tone='warning'>
          An address needs a pincode, and the map has none for this point. Move the pin a little, or
          search for the address.
        </FormAlert>
      )}
      <Button
        type='button'
        className='h-11 w-full'
        disabled={!pincode}
        onClick={() => {
          if (!pinned || !place || !pincode) return;
          onUse({
            point: pinned.point,
            area: place.area,
            city: place.city,
            pincode,
            served: hasStore(pinned.delivery)
          });
        }}
      >
        Use this place
      </Button>
    </>
  );
}
