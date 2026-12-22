import { z } from 'zod';

export const MIN_SEARCH_LETTERS = 3;
export const placeSearchSchema = z.object({
  query: z.string().trim().min(MIN_SEARCH_LETTERS).max(100)
});
