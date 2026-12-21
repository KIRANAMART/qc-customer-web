import { z } from 'zod';
import { phoneE164Schema } from './phone';

export const OTP_LENGTH = 6;

export const otpCodeSchema = z.string().regex(/^\d{6}$/, 'Enter the 6 digit code.');

export const verifyOtpSchema = z.object({
  phone: phoneE164Schema,
  code: otpCodeSchema,
  googleLinkToken: z.string().max(100).nullish()
});
export type VerifyOtpInput = z.input<typeof verifyOtpSchema>;
