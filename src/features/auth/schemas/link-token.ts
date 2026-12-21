import { z } from 'zod';

/** A token from an email link (confirm email). */
export const linkTokenSchema = z.object({ token: z.string().min(1).max(100) });

export const googleSignInSchema = z.object({ idToken: z.string().min(1).max(4096) });
