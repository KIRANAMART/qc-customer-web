// Helpers for the customer login dev end-to-end test (KAN-174). Every run makes its own new customer
// (random mobile + email), so no accounts or passwords are needed. Codes and links are read from the
// backend logs (SMS_DRIVER=log, MAIL_MAILER=log) with kubectl.
import { execSync } from 'node:child_process';

/** Customer web under test (dev by default). */
export const DEV_BASE_URL = process.env.E2E_BASE_URL ?? 'https://shop.130-210-93-66.sslip.io';

/** OTP SMS: written by the API pod right away. */
const DEFAULT_SMS_LOG_CMD =
  'kubectl -n kiranamart-dev logs deploy/qc-backend-api --since=10m --tail=5000';
/** Emails are queued notifications: the worker pod sends (logs) them. */
const DEFAULT_MAIL_LOG_CMD =
  'kubectl -n kiranamart-dev logs deploy/qc-backend-worker --since=10m --tail=5000';

/** A new 10 digit Indian mobile for this run (6 + 9 random digits: easy to spot as test data). */
export function newTestMobile(): string {
  return `6${String(Math.floor(Math.random() * 1e9)).padStart(9, '0')}`;
}

export function newTestEmail(tag: string): string {
  return `e2e-${tag}-${Date.now()}@kiranamart.test`;
}

/** Customer names allow letters only (no digits): "E2E" + the run time spelled in letters. */
export function newTestName(): string {
  const letters = String(Date.now())
    .slice(-6)
    .replace(/\d/g, (d) => 'abcdefghij'[Number(d)]!);
  return `Shopper ${letters[0]!.toUpperCase()}${letters.slice(1)}`;
}

/** The newest OTP sent to `mobile` (10 digits) in a piece of SMS log, or null. */
export function lastOtp(log: string, mobile: string): string | null {
  const codes: string[] = [];
  for (const line of log.split('\n')) {
    if (!line.includes(`+91${mobile}`)) continue;
    const m = line.match(/(\d{6}) is your KiranaMart login code/);
    if (m) codes.push(m[1]!);
  }
  return codes.at(-1) ?? null;
}

/**
 * The log mailer writes emails in MIME "quoted-printable" form: long lines are cut with "=" + newline
 * and "=" itself becomes "=3D". Undo that so the link is in one piece.
 */
export function decodeQuotedPrintable(text: string): string {
  return text.replace(/=\r?\n/g, '').replace(/=3D/gi, '=');
}

/** The newest customer link (/verify-email or /reset-password) in a piece of mail log, or null. */
export function lastLink(log: string, path: '/verify-email' | '/reset-password'): string | null {
  const links = decodeQuotedPrintable(log).match(
    new RegExp(`https?://[^\\s"'<>]+${path}\\?token=[A-Za-z0-9._-]+`, 'g')
  );
  return links?.at(-1) ?? null;
}

const run = (cmd: string) => execSync(cmd, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

async function poll<T>(what: string, read: () => T | null, timeoutMs: number): Promise<T> {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    const value = read();
    if (value !== null) return value;
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  throw new Error(`${what} not found in the backend log after ${timeoutMs / 1000} s.`);
}

/** Waits for a NEW OTP for `mobile` (not `seen`). E2E_SMS_LOG_CMD replaces the kubectl command. */
export function waitForOtp(mobile: string, seen: string | null = null, timeoutMs = 30_000) {
  const cmd = process.env.E2E_SMS_LOG_CMD ?? DEFAULT_SMS_LOG_CMD;
  return poll(
    `OTP for ${mobile} (${cmd})`,
    () => {
      const code = lastOtp(run(cmd), mobile);
      return code && code !== seen ? code : null;
    },
    timeoutMs
  );
}

/** The newest link of that kind already in the mail log, so a test can tell the next one apart. */
export function currentLink(path: '/verify-email' | '/reset-password'): string | null {
  return lastLink(run(process.env.E2E_MAIL_LOG_CMD ?? DEFAULT_MAIL_LOG_CMD), path);
}

/** Waits for a NEW link of that kind. E2E_MAIL_LOG_CMD replaces the kubectl command. */
export function waitForLink(
  path: '/verify-email' | '/reset-password',
  seen: string | null,
  timeoutMs = 60_000
) {
  const cmd = process.env.E2E_MAIL_LOG_CMD ?? DEFAULT_MAIL_LOG_CMD;
  return poll(
    `New ${path} link (${cmd})`,
    () => {
      const link = lastLink(run(cmd), path);
      return link && link !== seen ? link : null;
    },
    timeoutMs
  );
}
