export const RemoveButton = ({
  name,
  disabled,
  onClick
}: {
  name: string;
  disabled: boolean;
  onClick: () => void;
}) => (
  <button
    type='button'
    aria-label={`Remove ${name}`}
    className='focus-visible:ring-ring/50 min-h-11 shrink-0 rounded px-1 text-sm font-semibold underline outline-none focus-visible:ring-3 disabled:opacity-50'
    disabled={disabled}
    onClick={onClick}
  >
    Remove
  </button>
);
