import { cn } from '@kiranamart/ui-web';

export type Fact = [name: string, value: string | null | undefined];

/** Name and value in two columns. Facts without a value are left out. */
export function Facts({ facts, className }: { facts: Fact[]; className?: string }) {
  return (
    <dl className={cn('divide-y border-t text-sm', className)}>
      {facts.map(
        ([name, value]) =>
          value && (
            <div key={name} className='grid grid-cols-[8rem_1fr] gap-3 py-2.5'>
              <dt className='text-muted-foreground'>{name}</dt>
              <dd className='min-w-0 wrap-break-word whitespace-pre-line'>{value}</dd>
            </div>
          )
      )}
    </dl>
  );
}
