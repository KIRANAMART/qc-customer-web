// Google sign-in settings (KAN-174). Server only: read at runtime so one image works in every
// environment (dev, staging, prod each have their own OAuth client id). The id itself is public.

type Env = Record<string, string | undefined>;

const CLIENT_ID = /^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/;

/** Google OAuth web client id, or null when Google sign-in is off (not set or malformed). */
export function googleClientId(env: Env = process.env): string | null {
  const value = env.GOOGLE_CLIENT_ID?.trim();
  if (!value) return null;
  if (!CLIENT_ID.test(value) && env.APP_ENV !== 'test') {
    console.error(
      'GOOGLE_CLIENT_ID does not look like a Google web client id; Google sign-in is off.'
    );
    return null;
  }
  return value;
}
