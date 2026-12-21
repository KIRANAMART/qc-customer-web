import { z } from 'zod';
import { newPasswordSchema } from './password';

/** Sent to /api/auth/password/reset. */
export const resetPasswordSchema = z.object({
  token: z.string().min(1).max(100),
  password: newPasswordSchema
});

/** The form: new password + confirm. */
export const resetPasswordFormSchema = z
  .object({ password: newPasswordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, {
    message: 'The passwords do not match.',
    path: ['confirm']
  });
export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>;
