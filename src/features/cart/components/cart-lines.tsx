import type { CartLine } from '@/lib/cart/types';
import { rupees } from '@/lib/shop/money';

/** Only a plain list for now: pictures and the counters come with the cart (KAN-85). */
export function CartLines({ lines }: { lines: CartLine[] }) {
  return (
    <ul aria-label='Items' className='divide-y rounded-xl border px-3.5'>
      {lines.map((line) => (
        <li key={line.id} className='flex items-center gap-3 py-3'>
          <span className='flex min-w-0 flex-1 flex-col'>
            <span className='font-semibold'>{line.name}</span>
            <span className='text-muted-foreground text-sm'>
              {line.size}, {line.quantity} x
            </span>
          </span>
          <strong>{rupees(line.totalPaise)}</strong>
        </li>
      ))}
    </ul>
  );
}
