import { z } from 'zod';
import { normaliseIndianMobile } from '@/lib/phone/indian-mobile';

export const PHONE_MESSAGE =
  'Enter a valid 10 digit Indian mobile number starting with 6, 7, 8 or 9.';

/** What the customer types ("98765 43210"); same rule on client and server. */
export const phoneInputSchema = z
  .string()
  .trim()
  .refine((v) => normaliseIndianMobile(v) !== null, PHONE_MESSAGE);

/** Server side: any accepted spelling -> "+919876543210". */
export const phoneE164Schema = phoneInputSchema.transform((v) => normaliseIndianMobile(v)!);

export const requestOtpSchema = z.object({ phone: phoneE164Schema });
export type RequestOtpInput = z.input<typeof requestOtpSchema>;

export const phoneFormSchema = z.object({ phone: phoneInputSchema });
export type PhoneFormValues = z.infer<typeof phoneFormSchema>;
