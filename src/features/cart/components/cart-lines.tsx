import type { CartLineView } from '@/lib/cart/types';
import { CartLine } from './cart-line';

/** Only a plain list for now: pictures and the counters come with the cart (KAN-85). */
export function CartLines({
  lines,
  loading,
  locked,
  onRemove
}: {
  lines: CartLineView[];
  /** New amounts are on their way. */
  loading: boolean;
  locked: boolean;
  onRemove: (line: CartLineView) => void;
}) {
  return (
    <ul aria-label='Items' className='divide-y rounded-xl border px-3.5'>
      {lines.map((line) => (
        <CartLine
          key={line.id}
          line={line}
          loading={loading}
          locked={locked}
          onRemove={() => onRemove(line)}
        />
      ))}
    </ul>
  );
}
