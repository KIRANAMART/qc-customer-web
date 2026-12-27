import type { NextRequest } from 'next/server';
import { ApiError } from '@/lib/api/errors';
import { cleanWords, enoughLetters } from '@/lib/search/words';

/** ?q= of a search route; the backend is not asked for less than two letters. */
export function wordsFrom(req: NextRequest): string {
  const words = cleanWords(req.nextUrl.searchParams.get('q') ?? '');
  if (enoughLetters(words)) return words;
  const message = 'Type at least 2 letters.';
  throw new ApiError('VALIDATION_FAILED', { message, fields: { q: message } });
}
