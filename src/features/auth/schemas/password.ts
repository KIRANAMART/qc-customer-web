import { z } from 'zod';

export const PASSWORD_HINT = '8+ characters with a letter and a number.';

/** Customer password: 8 to 72 characters, at least one letter and one number (backend KAN-162). */
export const newPasswordSchema = z
  .string()
  .min(8, PASSWORD_HINT)
  .max(72, 'Use at most 72 characters.')
  .regex(/[A-Za-z]/, PASSWORD_HINT)
  .regex(/\d/, PASSWORD_HINT);
