import { Field, FieldError, FieldLabel, Input } from '@kiranamart/ui-web';
import { formatMobileInput } from '@/lib/phone/indian-mobile';

/** Indian mobile number with a fixed +91, shown 5 + 5 while typing. */
export function MobileField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  readOnly,
  disabled
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error: string | null;
  readOnly?: boolean;
  disabled?: boolean;
}) {
  return (
    <Field data-invalid={error !== null} data-disabled={disabled || undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className='flex items-stretch gap-2'>
        <span
          aria-hidden='true'
          className='border-input bg-muted text-muted-foreground flex items-center rounded-lg border px-3 text-sm'
        >
          +91
        </span>
        <Input
          id={id}
          name={id}
          type='tel'
          inputMode='numeric'
          autoComplete='tel-national'
          placeholder='10-digit mobile number'
          className='h-11'
          value={value}
          readOnly={readOnly}
          disabled={disabled}
          aria-invalid={error !== null || undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => onChange(formatMobileInput(e.target.value))}
          onBlur={onBlur}
        />
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  );
}
