import { z } from 'zod';
import { emailSchema } from './email';

export const emailLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.').max(255)
});
export type EmailLoginInput = z.infer<typeof emailLoginSchema>;
