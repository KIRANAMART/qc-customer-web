import { Button } from '@kiranamart/ui-web';

/** "‹ Change number", "‹ Use mobile number" ... at the top of a step. */
export function BackLink({
  onClick,
  children
}: {
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button type='button' variant='link' className='h-auto self-start px-0' onClick={onClick}>
      <span aria-hidden='true'>‹ </span>
      {children}
    </Button>
  );
}
