import { Button } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';

/** "Use my current location". The browser asks for permission only after this tap. */
export function DetectButton({ asking, onClick }: { asking: boolean; onClick: () => void }) {
  return (
    <Button
      type='button'
      variant='outline'
      disabled={asking}
      onClick={onClick}
      className='border-primary bg-primary/10 h-auto min-h-14 w-full justify-start gap-3 px-3 py-2 text-left'
    >
      <Icons.locate className='text-primary size-5' />
      <span>
        <span className='block font-semibold'>
          {asking ? 'Finding you…' : 'Use my current location'}
        </span>
        <span className='text-muted-foreground block text-xs font-normal'>
          {asking ? 'Tap Allow if your browser asks' : 'We ask your browser for permission'}
        </span>
      </span>
    </Button>
  );
}
