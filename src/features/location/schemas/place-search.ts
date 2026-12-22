import { z } from 'zod';

export const MIN_SEARCH_LETTERS = 3;

/** Google's rule for session tokens: up to 36 characters that are safe in a URL. */
const session = z.string().regex(/^[\w-]{1,36}$/);

export const placeSearchSchema = z.object({
  query: z.string().trim().min(MIN_SEARCH_LETTERS).max(100),
  session
});

export const placeDetailsSchema = z.object({ id: z.string().regex(/^[\w-]{1,300}$/), session });
