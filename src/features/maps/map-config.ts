/**
 * What the server hands to the browser. `none`: no map, places come from the search. `fake`: a drawn
 * map for local work and tests. `google`: Google Maps (KAN-270). The browser key is public by
 * design: Google accepts it only from our websites. Never put the server key in here.
 */
export type MapConfig =
  | { provider: 'none' }
  | { provider: 'fake' }
  | { provider: 'google'; browserKey: string };

/** Read on the server at request time, so one image works in every environment. */
export function mapConfig(env: Record<string, string | undefined> = process.env): MapConfig {
  const browserKey = env.GOOGLE_MAPS_BROWSER_KEY?.trim();
  if (env.MAP_PROVIDER === 'google' && browserKey) return { provider: 'google', browserKey };
  // Streets on the drawn map are not real, so no real order may depend on it.
  if (env.MAP_PROVIDER === 'fake' && env.APP_ENV !== 'production') return { provider: 'fake' };
  return { provider: 'none' };
}
