// For route handlers: this place, this customer. Nothing of it comes from the body of the request.
import { optionalAccessToken } from '@/lib/auth/session';
import type { QuoteContext } from '@/lib/bill/types';
import { getChosenLocation } from '@/lib/location/current-location';

export async function requestContext(): Promise<QuoteContext> {
  const accessToken = await optionalAccessToken();
  return { point: (await getChosenLocation())?.point ?? null, accessToken };
}
