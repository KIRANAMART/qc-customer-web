/** `none`: no map yet, places come from the search. `fake`: a drawn map for local work and tests. */
export type MapProviderName = 'none' | 'fake';

/** MAP_PROVIDER, read on the server at request time so one image works in every environment. */
export function mapProviderName(
  env: Record<string, string | undefined> = process.env
): MapProviderName {
  // Streets on the drawn map are not real, so no real order may depend on it.
  return env.MAP_PROVIDER === 'fake' && env.APP_ENV !== 'production' ? 'fake' : 'none';
}
