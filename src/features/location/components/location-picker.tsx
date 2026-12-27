'use client';

import { useState } from 'react';
import { ResponsiveSheet, SheetHeading } from '@/components/responsive-sheet';
import { AddressEditor } from '@/features/addresses/components/address-editor';
import type { PinStart } from '../hooks/use-pinned-place';
import { useChooseAddress } from '../api/use-choose-address';
import { ChooseStep } from './choose-step';
import { DeliverHereStep } from './deliver-here-step';
import { useLocation } from './location-provider';
import { FormAlert } from '@/components/form-alert';

type Step =
  | { name: 'choose' }
  | { name: 'pin'; start: PinStart }
  | { name: 'add-address'; isFirst: boolean };

/** The location picker (STR-W4.1): current location, search or a saved address. */
export function LocationPicker({
  open,
  onOpenChange,
  note
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Why the picker opened, when the customer did not ask for it. */
  note?: string;
}) {
  return (
    <ResponsiveSheet open={open} onOpenChange={onOpenChange} className='sm:max-w-[540px]'>
      <PickerSteps note={note} />
    </ResponsiveSheet>
  );
}

function PickerSteps({ note }: { note?: string }) {
  const [step, setStep] = useState<Step>({ name: 'choose' });
  const { locationChanged } = useLocation();
  const chooseAddress = useChooseAddress();

  const deliverTo = (addressId: string) =>
    chooseAddress.mutate(addressId, { onSuccess: ({ location }) => locationChanged(location) });

  switch (step.name) {
    case 'choose':
      return (
        <>
          <SheetHeading>Where should we deliver?</SheetHeading>
          {note && <p className='text-muted-foreground text-sm'>{note}</p>}
          {chooseAddress.isError && (
            <FormAlert>
              Couldn&apos;t use this address. Check your internet and try again.
            </FormAlert>
          )}
          <ChooseStep
            onFound={(start) => setStep({ name: 'pin', start })}
            onChooseAddress={deliverTo}
            choosing={chooseAddress.isPending}
            onAddAddress={(isFirst) => setStep({ name: 'add-address', isFirst })}
          />
        </>
      );
    case 'pin':
      return <DeliverHereStep start={step.start} onBack={() => setStep({ name: 'choose' })} />;
    case 'add-address':
      return (
        <AddressEditor
          address={null}
          isFirst={step.isFirst}
          onBack={() => setStep({ name: 'choose' })}
          onSaved={(address) => {
            // Saved is saved: when choosing it fails, it is in the list with the message above.
            setStep({ name: 'choose' });
            deliverTo(address.id);
          }}
        />
      );
  }
}
