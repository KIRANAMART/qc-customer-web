import { cn } from '@kiranamart/ui-web';
import { rupees, unitPriceText } from '@/lib/shop/money';
import { sizeText } from '@/lib/shop/product';
import type { SizeWithSellers } from '@/lib/shop/types';

/** Pack sizes, small to large: up to three as boxes, more as a row to swipe. */
export function SizePicker({
  sizes,
  chosen,
  onChoose
}: {
  sizes: SizeWithSellers[];
  chosen: SizeWithSellers;
  onChoose: (size: SizeWithSellers) => void;
}) {
  if (sizes.length < 2) return null;
  const row = sizes.length > 3;
  return (
    <fieldset className='min-w-0'>
      <legend className='pb-1.5 text-sm font-bold'>Size</legend>
      <div
        className={cn(
          'gap-2',
          // Room for the focus ring inside the scroll area.
          row ? 'relative -m-1 flex overflow-x-auto p-1' : 'grid',
          sizes.length === 2 && 'grid-cols-2',
          sizes.length === 3 && 'grid-cols-3'
        )}
      >
        {sizes.map((size) => (
          <label
            key={size.id}
            className={cn(
              'has-focus-visible:ring-ring/50 relative flex cursor-pointer flex-col rounded-xl border-2 px-2.5 py-2 text-sm has-focus-visible:ring-3',
              row && 'w-29 shrink-0',
              size.id === chosen.id ? 'border-primary bg-primary/10' : 'border-border',
              !size.in_stock && 'bg-muted text-muted-foreground'
            )}
          >
            <input
              type='radio'
              name='size'
              className='sr-only'
              checked={size.id === chosen.id}
              onChange={() => onChoose(size)}
            />
            <strong>{sizeText(size)}</strong>
            {size.seller.price && <span>{rupees(size.seller.price.price_paise)}</span>}
            <span className='text-muted-foreground text-xs'>
              {size.in_stock ? unitPriceText(size.seller, size.seller.price) : 'Out of stock'}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
