import { expect, test, type Page } from '@playwright/test';
import {
  currentLink,
  DEV_BASE_URL,
  newTestEmail,
  newTestMobile,
  newTestName,
  waitForLink,
  waitForOtp
} from './dev-env';

// KAN-174 (IAM-I5): customer login against the REAL dev stack: browser -> https://shop.<domain>
// (AUTH_MODE=laravel) -> Kong -> qc-backend /customer/v1/auth. OTP codes come from the API log
// (SMS_DRIVER=log), email links from the worker log (MAIL_MAILER=log). See e2e-dev/README.md.
// Google with a real Google account cannot be automated: the CI smoke tests cover the flow with a fake
// Google, the backend tests the real token check, and this test checks Google's button and the backend.

test.describe.configure({ mode: 'serial' });

const person = {
  mobile: newTestMobile(),
  email: newTestEmail('otp'),
  name: newTestName(),
  password: `Shop${Date.now() % 100000}x`
};
const pretty = (m: string) => `+91 ${m.slice(0, 5)} ${m.slice(5)}`;

const lastOtpAt = new Map<string, { at: number; code: string }>();

async function otpLogin(page: Page, mobile: string) {
  // The backend sends a new code for the same number only after 30 s.
  const last = lastOtpAt.get(mobile);
  if (last) await page.waitForTimeout(Math.max(0, last.at + 31_000 - Date.now()));
  await page.getByLabel('Mobile number').fill(mobile);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Enter OTP' })).toBeVisible();
  const code = await waitForOtp(mobile, last?.code ?? null);
  lastOtpAt.set(mobile, { at: Date.now(), code });
  await page.getByLabel('One-time code').fill(code);
}

async function logout(page: Page) {
  await page.goto('/account');
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/logged-out$/);
}

test('OTP: a new mobile signs up with the code from the SMS log, then completes the profile', async ({
  page,
  context
}) => {
  await page.goto('/login?next=%2Faccount');
  await otpLogin(page, person.mobile);

  await expect(page).toHaveURL(/\/complete-profile/);
  await page.getByLabel('Full name').fill(person.name);
  await page.getByLabel('Email (optional)').fill(person.email);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole('heading', { name: person.name })).toBeVisible();
  await expect(page.getByText(pretty(person.mobile))).toBeVisible();

  // Tokens only in httpOnly cookies; the refresh token only for /api/auth.
  const cookies = await context.cookies();
  const access = cookies.find((c) => c.name === 'qc_cust_at');
  const refresh = cookies.find((c) => c.name === 'qc_cust_rt');
  expect(access?.httpOnly && refresh?.httpOnly).toBe(true);
  expect(access?.value).toMatch(/^qcca_/);
  expect(refresh?.path).toBe('/api/auth');

  // Access token gone (as after 15 min): the session is renewed silently with the refresh token.
  await context.clearCookies({ name: 'qc_cust_at' });
  await page.goto('/account');
  await expect(page.getByRole('heading', { name: person.name })).toBeVisible();

  await logout(page);
  await page.goto('/account');
  await expect(page).toHaveURL(/\/login\?next=%2Faccount$/);
});

test('wrong OTP is refused by the backend', async ({ page }) => {
  const mobile = newTestMobile();
  await page.goto('/login');
  await page.getByLabel('Mobile number').fill(mobile);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  const real = await waitForOtp(mobile);
  const wrong = real === '000000' ? '111111' : '000000';
  await page.getByLabel('One-time code').fill(wrong);
  await expect(page.getByText(/Wrong OTP\. 4 tries left\./)).toBeVisible();
  await page.getByLabel('One-time code').fill(real);
  await expect(page).toHaveURL(/\/complete-profile/);
});

test('email: forgot password gives the OTP account a password; email login opens the SAME account', async ({
  page
}) => {
  const seen = currentLink('/reset-password');
  await page.goto('/login?method=email');
  await page.getByLabel('Email').fill(person.email);
  await page.getByRole('button', { name: 'Forgot password?' }).click();
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.getByText(/If an account exists for/)).toBeVisible();

  const link = await waitForLink('/reset-password', seen);
  await page.goto(new URL(link).pathname + new URL(link).search);
  await page.getByLabel('New password', { exact: true }).fill(person.password);
  await page.getByLabel('Confirm new password').fill(person.password);
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByRole('heading', { name: 'Password changed' })).toBeVisible();

  // The link works only once.
  await page.goto(new URL(link).pathname + new URL(link).search);
  await page.getByLabel('New password', { exact: true }).fill(`${person.password}y`);
  await page.getByLabel('Confirm new password').fill(`${person.password}y`);
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByRole('heading', { name: 'Link expired' })).toBeVisible();

  await page.goto('/login?method=email&next=%2Faccount');
  await page.getByLabel('Email').fill(person.email);
  await page.getByLabel('Password').fill(person.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole('heading', { name: person.name })).toBeVisible();
  await expect(page.getByText(pretty(person.mobile))).toBeVisible(); // one account: same mobile
  await logout(page);

  // And OTP again lands in that same account (no complete-profile step now).
  await page.goto('/login?next=%2Faccount');
  await otpLogin(page, person.mobile);
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole('heading', { name: person.name })).toBeVisible();
});

test('email: register, confirm link from the mail log, then log in', async ({ page }) => {
  const email = newTestEmail('reg');
  const name = newTestName();
  const seen = currentLink('/verify-email');
  await page.goto('/login?method=email');
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(person.password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();

  // Not confirmed yet: login refused.
  await page.goto('/login?method=email');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(person.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByText('Please verify your email first.', { exact: false })).toBeVisible();

  const link = await waitForLink('/verify-email', seen);
  await page.goto(new URL(link).pathname + new URL(link).search);
  await expect(page.getByRole('heading', { name: 'Email confirmed' })).toBeVisible();

  await page.goto('/login?method=email');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(person.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: `Account: ${name}` })).toBeVisible();
});

test('Google: real verifier is on and Google’s button loads with our client id', async ({
  page,
  request
}) => {
  const { clientId } = (await (await request.get('/api/auth/google/config')).json()) as {
    clientId: string | null;
  };
  test.skip(
    !clientId,
    'GOOGLE_CLIENT_ID is not set on dev yet (qc-gitops docs/google-sign-in.md).'
  );

  // A made-up token reaches the backend's real check: 401 "invalid", not 503 "not available".
  const origin = new URL(DEV_BASE_URL).origin;
  const res = await request.post('/api/auth/google', {
    data: { idToken: 'eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJ4In0.c2ln' },
    headers: { Origin: origin }
  });
  expect(res.status()).toBe(401);
  expect((await res.json()).code).toBe('GOOGLE_TOKEN_INVALID');

  // Google draws its own button (with its logo) plus an iframe carrying our client id.
  await page.goto('/login');
  const frame = page.locator('iframe[src*="accounts.google.com/gsi/button"]');
  await expect(frame).toBeAttached({ timeout: 15_000 });
  await expect(frame).toHaveAttribute(
    'src',
    new RegExp(`client_id=${clientId!.replace(/\./g, '\\.')}`)
  );
  await expect(page.getByRole('button', { name: /Continue with Google/ }).first()).toBeVisible();
});
