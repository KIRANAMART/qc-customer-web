/** Title + short line at the top of every login step. */
export function StepHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className='space-y-1'>
      <h2 className='text-xl font-bold tracking-tight'>{title}</h2>
      {children && <p className='text-muted-foreground text-sm'>{children}</p>}
    </div>
  );
}
