import { cn } from '@kiranamart/ui-web';

/** Banner above a form: errors (role=alert) or neutral notes (polite live region). */
export function FormAlert({
  tone = 'error',
  children,
  className
}: {
  tone?: 'error' | 'info' | 'success';
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-lg border px-3 py-2 text-sm',
        tone === 'error' && 'border-destructive/30 bg-destructive/10 text-destructive',
        tone === 'info' && 'border-border bg-muted text-foreground',
        tone === 'success' && 'border-primary/30 bg-primary/10 text-foreground',
        className
      )}
    >
      {children}
    </div>
  );
}
