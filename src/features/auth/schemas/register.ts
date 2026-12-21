import { z } from 'zod';
import { emailSchema } from './email';
import { newPasswordSchema } from './password';
import { nameSchema } from './profile';

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: newPasswordSchema
});
export type RegisterInput = z.infer<typeof registerSchema>;
