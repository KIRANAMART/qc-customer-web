import type { ReactNode } from 'react';

/** One tappable line of the picker: a search result or a saved address. */
export function OptionRow({
  icon,
  title,
  text,
  note,
  disabled,
  onClick
}: {
  icon: ReactNode;
  title: string;
  text: string;
  /** Third line, e.g. the delivery time. */
  note?: ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type='button'
      disabled={disabled}
      onClick={onClick}
      className='hover:bg-muted focus-visible:ring-ring/50 flex min-h-14 w-full items-start gap-3 rounded-lg px-1 py-2.5 text-left outline-none focus-visible:ring-3 disabled:opacity-60'
    >
      {icon}
      <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
        <span className='text-sm font-semibold'>{title}</span>
        <span className='text-muted-foreground text-xs'>{text}</span>
        {note}
      </span>
    </button>
  );
}
