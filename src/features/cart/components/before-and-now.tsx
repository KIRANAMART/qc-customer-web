import { Icons } from '@/components/icons';

/** "₹219 → ₹229", read out as "before ₹219, now ₹229". */
export const BeforeAndNow = ({ before, now }: { before: string; now: string }) => (
  <span className='inline-flex items-center gap-1 whitespace-nowrap'>
    <span className='sr-only'>before </span>
    <s className='text-muted-foreground'>{before}</s>
    <Icons.next aria-hidden className='size-3.5' />
    <span className='sr-only'>, now </span>
    <strong>{now}</strong>
  </span>
);
