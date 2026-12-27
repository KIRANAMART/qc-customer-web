import type { ReactNode } from 'react';

/** Title, one sentence and a way on, in the middle of the page: errors, not found, nothing here. */
export function ShopMessage({
  title,
  children,
  action,
  as: Heading = 'h1'
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
  as?: 'h1' | 'h2';
}) {
  return (
    <div className='flex flex-col items-center gap-3 px-4 py-10 text-center'>
      <Heading className='text-xl leading-tight font-bold'>{title}</Heading>
      <p className='text-muted-foreground max-w-md'>{children}</p>
      {action}
    </div>
  );
}
