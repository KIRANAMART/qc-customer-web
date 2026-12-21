import { z } from 'zod';

/** Trimmed, lower-cased, RFC check (wireframe W5.3). */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email address.').max(191, 'Email is too long.'));

export const emailOnlySchema = z.object({ email: emailSchema });
export type EmailOnlyInput = z.infer<typeof emailOnlySchema>;
