import { cn } from '@kiranamart/ui-web';
import { LABEL_TEXT } from '@/lib/addresses/address-text';
import type { AddressLabel } from '@/lib/addresses/types';

const LABELS = Object.keys(LABEL_TEXT) as AddressLabel[];

/** "Save as": Home, Work or Other. */
export function LabelChoice({
  value,
  onChange,
  disabled
}: {
  value: AddressLabel;
  onChange: (label: AddressLabel) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled} className='flex flex-col gap-2'>
      <legend className='mb-2 text-sm font-medium'>Save as</legend>
      <div className='flex flex-wrap gap-2'>
        {LABELS.map((label) => (
          <label
            key={label}
            className={cn(
              'has-focus-visible:ring-ring/50 flex h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold has-focus-visible:ring-3',
              label === value && 'border-primary bg-primary/10',
              disabled && 'opacity-60'
            )}
          >
            <input
              type='radio'
              name='address-label'
              value={label}
              checked={label === value}
              onChange={() => onChange(label)}
              className='accent-primary size-4'
            />
            {LABEL_TEXT[label]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
