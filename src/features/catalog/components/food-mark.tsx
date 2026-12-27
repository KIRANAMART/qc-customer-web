import { cn } from '@kiranamart/ui-web';
import { FOOD_TYPES } from '@/lib/shop/product';

/** The veg / non-veg sign of Indian food packs. Nothing for things that are not food. */
export function FoodMark({ type, className }: { type: string | null; className?: string }) {
  const label = type && FOOD_TYPES[type];
  if (!label) return null;
  return (
    <svg
      role='img'
      aria-label={label}
      viewBox='0 0 16 16'
      className={cn('size-4 shrink-0', type === 'veg' ? 'text-veg' : 'text-non-veg', className)}
    >
      <rect
        x='1'
        y='1'
        width='14'
        height='14'
        rx='2'
        className='fill-background'
        stroke='currentColor'
        strokeWidth='1.6'
      />
      {type === 'veg' ? (
        <circle cx='8' cy='8' r='3.6' fill='currentColor' />
      ) : (
        <path d='M8 4l4.4 7.6H3.6z' fill='currentColor' />
      )}
    </svg>
  );
}
