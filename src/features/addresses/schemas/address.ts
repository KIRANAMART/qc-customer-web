import { z } from 'zod';
import { pointSchema } from '@/lib/location/schemas';
import { normaliseIndianMobile } from '@/lib/phone/indian-mobile';

const text = (min: number, max: number, required: string) =>
  z.string().trim().min(min, required).max(max, `At most ${max} characters`);

export const RECEIVER_PHONE_MESSAGE = 'Enter a 10-digit mobile number';

/** What the customer types. One schema for add and edit (STR-W4). */
export const addressFormSchema = z
  .object({
    label: z.enum(['home', 'work', 'other']),
    customLabel: z.string().trim(),
    house: text(1, 60, 'Enter your flat, house or floor'),
    buildingStreet: text(2, 100, 'Enter your building or street'),
    landmark: z.string().trim().max(100, 'At most 100 characters'),
    receiverName: text(2, 60, 'Enter the name of the receiver'),
    receiverPhone: z
      .string()
      .refine((v) => normaliseIndianMobile(v) !== null, RECEIVER_PHONE_MESSAGE),
    isDefault: z.boolean()
  })
  .superRefine((v, ctx) => {
    if (v.label !== 'other') return;
    const message =
      v.customLabel.length < 2
        ? 'Give this address a name'
        : v.customLabel.length > 20
          ? 'At most 20 characters'
          : null;
    if (message) ctx.addIssue({ code: 'custom', path: ['customLabel'], message });
  });
export type AddressFormValues = z.infer<typeof addressFormSchema>;

/** Our API: the form plus what the pin says. Answers an AddressInput. */
export const saveAddressSchema = z
  .intersection(
    addressFormSchema,
    z.object({
      area: z.string().trim().min(1).max(150),
      city: z.string().trim().min(1).max(80).nullable(),
      pincode: z.string().regex(/^[1-9]\d{5}$/),
      point: pointSchema
    })
  )
  .transform((v) => ({
    ...v,
    customLabel: v.label === 'other' ? v.customLabel : null,
    landmark: v.landmark || null,
    receiverPhone: normaliseIndianMobile(v.receiverPhone)!
  }));
export type SaveAddressBody = z.input<typeof saveAddressSchema>;
