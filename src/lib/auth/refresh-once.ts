// A refresh token works once: the backend takes a second use for a theft and ends the session.
// But one browser often asks twice at almost the same time, after the 15 min token ended: several
// tabs, or a page and a call of the browser. All of them get the answer of the first one (KAN-384, as in
// qc-vendor-web).
// Kept in memory, so this covers one server process. More than one replica needs a shared store.
import type { SignInResult } from './types';

/** Long enough for requests that left before the browser had the new cookies. */
const KEEP_MS = 30_000;

const answers = new Map<string, Promise<SignInResult>>();

export function refreshOnce(
  refreshToken: string,
  refresh: (token: string) => Promise<SignInResult>
): Promise<SignInResult> {
  const known = answers.get(refreshToken);
  if (known) return known;
  const answer = refresh(refreshToken);
  answers.set(refreshToken, answer);
  const forget = () => answers.delete(refreshToken);
  answer.then(
    () => setTimeout(forget, KEEP_MS).unref?.(),
    // An outage must not stick: the next request tries again.
    forget
  );
  return answer;
}
