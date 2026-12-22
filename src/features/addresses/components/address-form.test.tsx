import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/errors';
import { saveAddressSchema, type AddressFormValues } from '../schemas/address';
import { AddressForm, type AddressPlace } from './address-form';

const initial: AddressFormValues = {
  label: 'home',
  customLabel: '',
  house: '12, 2nd floor',
  buildingStreet: 'Lakeview Apartments',
  landmark: '',
  receiverName: 'Neha Gupta',
  receiverPhone: '98765 43210',
  isDefault: false
};
const place: AddressPlace = {
  point: { latitude: 12.9719, longitude: 77.6412 },
  area: 'Indiranagar',
  city: 'Bengaluru',
  pincode: '560038',
  served: true
};

function renderForm(props: Partial<React.ComponentProps<typeof AddressForm>> = {}) {
  const onSave = vi.fn(async () => {});
  render(
    <AddressForm
      initial={initial}
      place={place}
      placeChanged={false}
      isNew
      alwaysDefault={false}
      onChangePin={() => {}}
      onSave={onSave}
      {...props}
    />
  );
  return onSave;
}
const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('AddressForm', () => {
  it('checks on save, focuses the first wrong field, then saves', async () => {
    const onSave = renderForm();
    fill('Flat, house or floor', ' ');
    fill('Mobile number', '98765');
    fireEvent.click(screen.getByRole('radio', { name: 'Other' }));
    press('Save address');
    expect(await screen.findByText('Enter your flat, house or floor')).toBeInTheDocument();
    expect(screen.getByText('Enter a 10-digit mobile number')).toBeInTheDocument();
    expect(screen.getByText('Give this address a name')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Flat, house or floor')).toHaveFocus());
    expect(onSave).not.toHaveBeenCalled();

    fill('Flat, house or floor', '8');
    fill('Mobile number', '9845012345');
    fill('Name for this address', "Mum's house");
    press('Save address');
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith({
        ...initial,
        house: '8',
        label: 'other',
        customLabel: "Mum's house",
        receiverPhone: '98450 12345'
      })
    );
  });

  it('locks while saving and keeps everything after an error', async () => {
    let fail: (e: Error) => void = () => {};
    renderForm({
      onSave: () =>
        new Promise((_ok, no) => {
          fail = no;
        })
    });
    press('Save address');
    expect(await screen.findByRole('button', { name: 'Saving…' })).toBeDisabled();
    expect(screen.getByLabelText('Flat, house or floor')).toBeDisabled();
    fail(new ApiError('SERVER_ERROR', { requestId: 'req_9' }));
    expect(
      await screen.findByText(
        "Couldn't save the address. Nothing is lost, try again. Request id req_9."
      )
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Flat, house or floor')).toHaveValue('12, 2nd floor');
  });

  it('shows messages of the server on their field, and the limit above the form', async () => {
    const onSave = vi
      .fn<(v: AddressFormValues) => Promise<void>>()
      .mockRejectedValueOnce(
        new ApiError('VALIDATION_FAILED', { fields: { receiverPhone: 'Not a mobile.' } })
      )
      .mockRejectedValueOnce(new ApiError('ADDRESS_LIMIT_REACHED', { message: 'You have 10.' }));
    renderForm({ onSave });
    press('Save address');
    expect(await screen.findByText('Not a mobile.')).toBeInTheDocument();
    fill('Mobile number', '9845012345');
    press('Save address');
    expect(await screen.findByText('You have 10.')).toBeInTheDocument();
  });

  it('edit: saves only a change, and the default stays the default', () => {
    renderForm({ isNew: false, alwaysDefault: true, initial: { ...initial, isDefault: true } });
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'This is your default address' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    fill('Landmark (optional)', 'Opposite the park');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled();
  });

  it('edit: a moved pin alone can be saved; outside the area says so', () => {
    renderForm({ isNew: false, placeChanged: true, place: { ...place, served: false } });
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled();
    expect(screen.getByText("We don't deliver here yet.")).toBeInTheDocument();
  });
});

describe('saveAddressSchema', () => {
  it('cleans what the backend gets', () => {
    const { served: _served, ...pin } = place;
    const saved = saveAddressSchema.parse({ ...initial, ...pin, customLabel: 'left over' });
    expect(saved).toMatchObject({
      customLabel: null,
      landmark: null,
      receiverPhone: '+919876543210',
      pincode: '560038'
    });
    expect(saveAddressSchema.safeParse({ ...initial, ...pin, pincode: '' }).success).toBe(false);
  });
});
