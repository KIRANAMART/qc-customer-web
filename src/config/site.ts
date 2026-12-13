// Site settings read from env vars AT RUNTIME (not at build time), so one Docker image
// can be promoted unchanged from dev to staging to prod (doc 10: immutable image tags).

export type SiteConfig = {
  name: string;
  description: string;
  /** Public origin without trailing slash, e.g. https://www.kiranamart.in */
  url: string;
  /** Only production may be indexed by search engines. */
  indexing: boolean;
  locale: string;
};

type Env = Record<string, string | undefined>;

const DEFAULT_URL = 'http://localhost:3000';

export function getSiteConfig(env: Env = process.env): SiteConfig {
  return {
    name: 'KiranaMart',
    description:
      'Groceries and daily essentials from your nearest KiranaMart store, delivered in minutes.',
    url: normaliseUrl(env.SITE_URL),
    indexing: env.SITE_INDEXING === 'true',
    locale: 'en_IN'
  };
}

function normaliseUrl(value: string | undefined): string {
  if (!value) return DEFAULT_URL;
  try {
    return new URL(value).origin;
  } catch {
    return DEFAULT_URL;
  }
}
