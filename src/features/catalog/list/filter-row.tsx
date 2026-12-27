import { Checkbox } from '@kiranamart/ui-web';

/** One tick with the number of products behind it. */
export function FilterRow({
  label,
  count,
  checked,
  onChange
}: {
  label: string;
  count: number;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className='flex min-h-11 items-center gap-2.5 text-sm sm:min-h-9'>
      <Checkbox className='size-5' checked={checked} onCheckedChange={onChange} />
      <span className='flex-1'>{label}</span>
      <span className='text-muted-foreground'>
        {count} <span className='sr-only'>products</span>
      </span>
    </label>
  );
}
