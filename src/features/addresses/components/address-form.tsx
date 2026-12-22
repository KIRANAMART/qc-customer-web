'use client';

import { Button, useAppForm } from '@kiranamart/ui-web';
import { useRef, useState } from 'react';
import { FormAlert } from '@/components/form-alert';
import { MobileField } from '@/components/mobile-field';
import { requestIdText } from '@/lib/api/error-text';
import { isApiError } from '@/lib/api/errors';
import type { GeoPoint } from '@/lib/location/types';
import { addressFormSchema, type AddressFormValues } from '../schemas/address';
import { LabelChoice } from './label-choice';

/** What the pin says; never typed. */
export interface AddressPlace {
  point: GeoPoint;
  area: string;
  city: string | null;
  pincode: string;
  /** A store covers it, open or not. */
  served: boolean;
}

const INPUT = 'h-11';

/** The one form for adding and editing an address. */
export function AddressForm({
  initial,
  place,
  placeChanged,
  isNew,
  alwaysDefault,
  onChangePin,
  onSave
}: {
  initial: AddressFormValues;
  place: AddressPlace;
  /** The pin moved while editing: there is something to save. */
  placeChanged: boolean;
  isNew: boolean;
  /** First or current default address: only making another one the default changes that. */
  alwaysDefault: boolean;
  onChangePin: () => void;
  /** Throws ApiError when saving fails. */
  onSave: (values: AddressFormValues) => Promise<void>;
}) {
  const [error, setError] = useState<string | null>(null);
  const element = useRef<HTMLFormElement>(null);

  // After React has marked the wrong fields.
  const focusFirstError = () =>
    requestAnimationFrame(() =>
      element.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    );

  const form = useAppForm({
    defaultValues: initial,
    validators: { onSubmit: addressFormSchema, onChange: undefined },
    onSubmitInvalid: focusFirstError,
    onSubmit: async ({ value, formApi }) => {
      setError(null);
      try {
        await onSave(value);
      } catch (e) {
        if (isApiError(e, 'ADDRESS_LIMIT_REACHED')) return setError(e.message);
        const fields = isApiError(e, 'VALIDATION_FAILED') ? Object.entries(e.fields) : [];
        const known = fields.filter(([name]) => name in initial);
        for (const [name, message] of known) {
          formApi.setFieldMeta(name as keyof AddressFormValues, (meta) => ({
            ...meta,
            isTouched: true,
            errorMap: { ...meta.errorMap, onSubmit: [{ message }] }
          }));
        }
        if (known.length > 0) return void focusFirstError();
        setError(`Couldn't save the address. Nothing is lost, try again.${requestIdText(e)}`);
      }
    }
  });

  return (
    <form.Subscribe selector={(s) => [s.isSubmitting, s.isDefaultValue] as const}>
      {([saving, unchanged]) => (
        <form
          ref={element}
          noValidate
          className='flex flex-col gap-4'
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit();
          }}
        >
          {!place.served && (
            <FormAlert tone='warning'>
              <strong>We don&apos;t deliver here yet.</strong> You can save it for later, but not
              order to it.
            </FormAlert>
          )}
          {error && <FormAlert>{error}</FormAlert>}
          <div className='flex items-center gap-3 rounded-lg border px-3 py-2'>
            <div className='min-w-0 flex-1'>
              <strong className='block text-sm'>{place.area}</strong>
              <span className='text-muted-foreground text-xs'>
                {[place.city, place.pincode].filter(Boolean).join(' ')}
              </span>
            </div>
            <Button
              type='button'
              variant='link'
              className='h-11 px-1'
              disabled={saving}
              onClick={onChangePin}
            >
              Change pin
            </Button>
          </div>
          <div className='grid items-start gap-4 sm:grid-cols-2'>
            <form.AppField
              name='house'
              children={(f) => (
                <f.TextField
                  label='Flat, house or floor'
                  placeholder='e.g. 12, 2nd floor'
                  autoComplete='address-line1'
                  className={INPUT}
                  disabled={saving}
                />
              )}
            />
            <form.AppField
              name='buildingStreet'
              children={(f) => (
                <f.TextField
                  label='Building or street'
                  placeholder='e.g. Lakeview Apartments'
                  autoComplete='address-line2'
                  className={INPUT}
                  disabled={saving}
                />
              )}
            />
          </div>
          <form.AppField
            name='landmark'
            children={(f) => (
              <f.TextField
                label='Landmark (optional)'
                placeholder='e.g. Opposite the park'
                autoComplete='off'
                className={INPUT}
                disabled={saving}
              />
            )}
          />
          <form.AppField
            name='label'
            children={(f) => (
              <LabelChoice value={f.state.value} onChange={f.handleChange} disabled={saving} />
            )}
          />
          <form.Subscribe selector={(s) => s.values.label === 'other'}>
            {(named) =>
              named && (
                <form.AppField
                  name='customLabel'
                  children={(f) => (
                    <f.TextField
                      label='Name for this address'
                      placeholder="e.g. Mum's house"
                      autoComplete='off'
                      className={INPUT}
                      disabled={saving}
                    />
                  )}
                />
              )
            }
          </form.Subscribe>
          <div className='grid items-start gap-4 sm:grid-cols-2'>
            <form.AppField
              name='receiverName'
              children={(f) => (
                <f.TextField
                  label='Who receives the order?'
                  placeholder='Name'
                  autoComplete='name'
                  className={INPUT}
                  disabled={saving}
                />
              )}
            />
            <form.AppField
              name='receiverPhone'
              children={(f) => {
                const [first] = f.state.meta.errors as ({ message?: string } | undefined)[];
                return (
                  <MobileField
                    id='receiverPhone'
                    label='Mobile number'
                    value={f.state.value}
                    onChange={f.handleChange}
                    onBlur={f.handleBlur}
                    disabled={saving}
                    error={first?.message ?? null}
                  />
                );
              }}
            />
          </div>
          <form.AppField
            name='isDefault'
            children={(f) => (
              <f.CheckboxField
                label={alwaysDefault ? 'This is your default address' : 'Use as my default address'}
                disabled={saving || alwaysDefault}
              />
            )}
          />
          <Button
            type='submit'
            className='h-11 w-full'
            loading={saving}
            disabled={!isNew && unchanged && !placeChanged}
          >
            {saving ? 'Saving…' : isNew ? 'Save address' : 'Save changes'}
          </Button>
        </form>
      )}
    </form.Subscribe>
  );
}
