import { Badge, Button } from '@kiranamart/ui-web';
import { DeliveryLine } from '@/features/location/components/delivery-line';
import { addressLine, addressName } from '@/lib/addresses/address-text';
import type { CustomerAddress } from '@/lib/addresses/types';
import { formatMobileDisplay } from '@/lib/phone/indian-mobile';
import { AddressIcon } from './address-icon';

export function AddressCard({
  address,
  busy,
  onEdit,
  onDelete,
  onMakeDefault
}: {
  address: CustomerAddress;
  busy: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onMakeDefault: () => void;
}) {
  const name = addressName(address);
  const actions = [
    { text: 'Edit', run: onEdit },
    { text: 'Delete', run: onDelete },
    ...(address.isDefault ? [] : [{ text: 'Make default', run: onMakeDefault }])
  ];
  return (
    <article aria-label={name} className='flex gap-3 rounded-xl border px-4 pt-4 pb-1'>
      <AddressIcon label={address.label} />
      <div className='flex min-w-0 flex-1 flex-col gap-1 text-sm'>
        <div className='flex items-center gap-2'>
          <h2 className='text-base font-bold'>{name}</h2>
          {address.isDefault && <Badge variant='secondary'>Default</Badge>}
        </div>
        <p className='text-muted-foreground'>{addressLine(address)}</p>
        <p className='text-muted-foreground'>
          {address.receiverName}, {formatMobileDisplay(address.receiverPhone)}
        </p>
        <DeliveryLine delivery={address.delivery} />
        <div className='flex gap-4'>
          {actions.map(({ text, run }) => (
            <Button
              key={text}
              type='button'
              variant='link'
              className='h-11 px-0'
              aria-label={`${text}: ${name}`}
              disabled={busy}
              onClick={run}
            >
              {text}
            </Button>
          ))}
        </div>
      </div>
    </article>
  );
}
