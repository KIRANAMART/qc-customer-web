import { Button } from '@kiranamart/ui-web';
import { FormAlert } from '@/components/form-alert';
import { takenOffText } from '@/lib/coupons/problem-text';
import type { CouponProblem } from '@/lib/coupons/types';

/** Says once why the coupon is not in the cart any more. */
export function TakenOffBar({
  code,
  problem,
  works,
  onOpen
}: {
  code: string;
  problem: CouponProblem;
  works: number | undefined;
  onOpen: () => void;
}) {
  const [what, why] = takenOffText(code, problem);
  return (
    <FormAlert
      tone='warning'
      className='flex flex-wrap items-center justify-between gap-x-4 gap-y-1'
    >
      <span>
        <strong>{what}</strong> {why}
        {works ? ` ${works} other ${works === 1 ? 'coupon works' : 'coupons work'}.` : ''}
      </span>
      <Button type='button' variant='link' className='h-11 px-0' onClick={onOpen}>
        See coupons
      </Button>
    </FormAlert>
  );
}
