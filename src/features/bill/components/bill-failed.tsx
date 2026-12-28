import { Button } from '@kiranamart/ui-web';
import { FormAlert } from '@/components/form-alert';

export function BillFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <>
      <FormAlert>
        <strong>We could not work out the bill.</strong> Your cart is safe. Check your internet and
        try again.
      </FormAlert>
      <Button type='button' variant='outline' className='h-11 self-start px-5' onClick={onRetry}>
        Try again
      </Button>
    </>
  );
}
