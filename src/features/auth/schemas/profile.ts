import { z } from 'zod';

export const NAME_MESSAGE = 'Please enter your name (2 to 60 letters).';

export const nameSchema = z.string().trim().min(2, NAME_MESSAGE).max(60, NAME_MESSAGE);

/** Complete profile: name required, email optional (empty = none). */
export const profileSchema = z.object({
  name: nameSchema,
  email: z
    .string()
    .trim()
    .toLowerCase()
    .refine((v) => v === '' || z.email().safeParse(v).success, 'Enter a valid email address.')
    .transform((v) => (v === '' ? null : v))
});
export type ProfileFormValues = z.input<typeof profileSchema>;
