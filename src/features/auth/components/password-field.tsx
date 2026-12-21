'use client';

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  describedBy,
  fieldIds,
  useFieldContext,
  useFieldInvalid
} from '@kiranamart/ui-web';
import { PasswordInput } from './password-input';

/** TanStack Form field (ui-web form context) for passwords, with Show/Hide. */
export function PasswordField({
  label,
  description,
  autoComplete,
  placeholder,
  disabled
}: {
  label: string;
  description?: string;
  autoComplete: 'current-password' | 'new-password';
  placeholder?: string;
  disabled?: boolean;
}) {
  const field = useFieldContext<string>();
  const isInvalid = useFieldInvalid();
  const ids = fieldIds(field.name);
  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
      <PasswordInput
        id={field.name}
        name={field.name}
        value={field.state.value ?? ''}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={isInvalid || undefined}
        aria-describedby={describedBy(field.name, Boolean(description), isInvalid)}
      />
      {description && <FieldDescription id={ids.description}>{description}</FieldDescription>}
      {isInvalid && (
        <FieldError
          id={ids.error}
          errors={field.state.meta.errors as Array<{ message?: string } | undefined>}
        />
      )}
    </Field>
  );
}
