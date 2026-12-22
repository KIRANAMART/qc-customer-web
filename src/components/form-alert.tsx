import { cn } from '@kiranamart/ui-web';

/** Banner above a form or list: errors (role=alert), or notes read out politely. */
export function FormAlert({
  tone = 'error',
  children,
  className
}: {
  tone?: 'error' | 'warning' | 'info' | 'success';
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-lg border px-3 py-2 text-sm',
        tone === 'error' && 'border-destructive/30 bg-destructive/10 text-destructive',
        tone === 'warning' && 'border-warning bg-warning/15 text-foreground',
        tone === 'info' && 'border-border bg-muted text-foreground',
        tone === 'success' && 'border-primary/30 bg-primary/10 text-foreground',
        className
      )}
    >
      {children}
    </div>
  );
}
