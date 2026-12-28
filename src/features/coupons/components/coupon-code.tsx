import { cn } from '@kiranamart/ui-web';

export const CouponCode = ({ code, quiet = false }: { code: string; quiet?: boolean }) => (
  <span
    className={cn(
      'bg-background self-start rounded-md border border-dashed px-2 py-0.5 text-sm font-bold break-all',
      quiet ? 'text-muted-foreground' : 'border-primary text-primary'
    )}
  >
    {code}
  </span>
);
