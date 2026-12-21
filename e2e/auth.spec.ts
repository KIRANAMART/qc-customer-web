import { expect, test, type Page } from '@playwright/test';
import { useFakeGoogle } from './support/fake-google';

// Customer login smoke tests (KAN-168) on the production build with AUTH_MODE=mock
// (src/lib/auth/adapters/mock.ts): OTP 123456 works, 000000 is expired.
// Each test uses its own mobile/email because the mock keeps state for the whole server.

const randomMobile = () => `7${String(Math.floor(Math.random() * 1e9)).padStart(9, '0')}`;
const randomEmail = () => `e2e.${Date.now()}.${Math.floor(Math.random() * 1e6)}@example.com`;

async function requestOtp(page: Page, mobile: string) {
  await page.getByLabel('Mobile number').fill(mobile);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Enter OTP' })).toBeVisible();
}

test('account pages need login and are never indexed', async ({ page, request }) => {
  const res = await page.goto('/account');
  await expect(page).toHaveURL(/\/login\?next=%2Faccount$/);
  expect(res?.status()).toBe(200);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  await expect(page.getByRole('heading', { name: 'Log in or sign up' })).toBeVisible();

  const profile = await request.get('/complete-profile', { maxRedirects: 0 });
  expect(profile.status()).toBe(307);
  expect(profile.headers()['location']).toContain('/login?next=%2Fcomplete-profile');
  expect(profile.headers()['x-robots-tag']).toBe('noindex, nofollow');
});

test('new customer: OTP paste auto-submits, complete profile, account menu, logout', async ({
  page
}) => {
  await page.goto('/login');
  const mobile = randomMobile();
  await requestOtp(page, mobile);
  await expect(page.getByText(/Resend OTP in 0:\d\d/)).toBeVisible();

  // Paste the code: all 6 boxes fill and it submits without pressing Verify.
  await page.getByLabel('One-time code').evaluate((el) => {
    const data = new DataTransfer();
    data.setData('text', '123456');
    el.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true })
    );
  });

  await expect(page).toHaveURL(/\/complete-profile\?next=%2F$/);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Please enter your name (2 to 60 letters).')).toBeVisible();
  await page.getByLabel('Full name').fill('Asha Verma');
  await page.getByRole('button', { name: 'Continue' }).click();

  await expect(page).toHaveURL(/\/$/);
  await page.goto('/account');
  await expect(page.getByRole('heading', { name: 'Asha Verma' })).toBeVisible();
  await expect(page.getByText(`+91 ${mobile.slice(0, 5)} ${mobile.slice(5)}`)).toBeVisible();

  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/logged-out$/);
  await expect(page.getByRole('heading', { name: 'You are logged out.' })).toBeVisible();
  await page.goto('/account');
  await expect(page).toHaveURL(/\/login\?next=%2Faccount$/);
});

test('mobile number errors: invalid number and too many OTP requests', async ({ page }) => {
  await page.goto('/login');
  const phone = page.getByLabel('Mobile number');
  await phone.fill('1234567890');
  await phone.blur();
  await expect(
    page.getByText('Enter a valid 10 digit Indian mobile number starting with 6, 7, 8 or 9.')
  ).toBeVisible();

  await phone.fill('9000000000');
  await expect(phone).toHaveValue('90000 00000');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(
    page.getByText(/Too many OTP requests for this number\. Try again in 1[45]:\d\d/)
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeDisabled();
});

test('OTP errors: wrong code, expired code, resend waits for the timer', async ({ page }) => {
  await page.goto('/login');
  await requestOtp(page, randomMobile());
  const otp = page.getByLabel('One-time code');

  await otp.fill('111111');
  await expect(page.getByText('Wrong OTP. 4 tries left.')).toBeVisible();
  await expect(otp).toHaveAttribute('aria-invalid', 'true');

  await otp.press('0'); // the next key clears the wrong code
  await expect(otp).toHaveValue('0');
  await otp.pressSequentially('00000');
  await expect(
    page.getByText('This OTP has expired. Tap Resend OTP to get a new one.')
  ).toBeVisible();

  await expect(page.getByRole('button', { name: 'Resend OTP' })).toHaveCount(0);
  await expect(page.getByText(/Resend OTP in 0:\d\d/)).toBeVisible();
});

test('email: wrong password, unverified email, register and forgot password', async ({ page }) => {
  await page.goto('/login?method=email');
  await expect(page.getByRole('heading', { name: 'Log in with email' })).toBeVisible();

  await page.getByLabel('Email').fill('neha@example.com');
  await page.getByLabel('Password').fill('WrongPass1');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByText(/Email or password is wrong\./)).toBeVisible();

  await page.getByLabel('Email').fill('unverified@example.com');
  await page.getByLabel('Password').fill('Password1');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByText('Please verify your email first.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Resend link' }).click();
  await expect(page.getByText('Link sent again.')).toBeVisible();

  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('8+ characters with a letter and a number.').first()).toBeVisible();
  const email = randomEmail();
  await page.getByLabel('Full name').fill('Ravi Kumar');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('Secret123');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();
  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByRole('button', { name: /Resend link \(in 0:\d\d\)/ })).toBeDisabled();

  // Confirm link, then email login works.
  await page.goto(`/verify-email?token=${encodeURIComponent(`mock-verify:${email}`)}`);
  await expect(page.getByRole('heading', { name: 'Email confirmed' })).toBeVisible();
  await page.getByRole('link', { name: 'Log in with email' }).click();
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Forgot password?' }).click();
  await expect(page.getByRole('heading', { name: 'Reset password' })).toBeVisible();
  await expect(page.getByLabel('Email')).toHaveValue(email);
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.getByText(/If an account exists for/)).toBeVisible();

  await page.goto(`/reset-password?token=${encodeURIComponent(`mock-reset:${email}`)}`);
  await page.getByLabel('New password', { exact: true }).fill('NewSecret9');
  await page.getByLabel('Confirm new password').fill('NewSecret9');
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByRole('heading', { name: 'Password changed' })).toBeVisible();

  await page.goto('/login?method=email');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('NewSecret9');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: 'Account: Ravi Kumar' })).toBeVisible();
});

test('expired reset link shows the expired state', async ({ page }) => {
  await page.goto('/reset-password?token=expired');
  await page.getByLabel('New password', { exact: true }).fill('NewSecret9');
  await page.getByLabel('Confirm new password').fill('NewSecret9');
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByRole('heading', { name: 'Link expired' })).toBeVisible();
});

test('header login dialog on desktop keeps the customer on the page; menu logout', async ({
  page
}) => {
  // Google returns a token our backend rejects: error state, the customer goes on with OTP.
  await useFakeGoogle(page, 'not-a-real-google-token');
  await page.goto('/');
  await page.getByRole('button', { name: 'Login' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Log in or sign up' })).toBeVisible();

  await dialog.getByRole('button', { name: 'Continue with Google' }).click();
  await expect(
    dialog.getByText("Google sign-in didn't finish. Try again or use your mobile number.")
  ).toBeVisible();

  await dialog.getByLabel('Mobile number').fill('9876543210');
  await dialog.getByRole('button', { name: 'Continue', exact: true }).click();
  await dialog.getByLabel('One-time code').fill('123456');
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);

  // Existing customer (profile done): no complete-profile step. Access token refresh keeps them in.
  const account = page.getByRole('button', { name: 'Account: Neha Gupta' });
  await expect(account).toBeVisible();
  await page.context().clearCookies({ name: 'qc_cust_at' });
  await page.goto('/account');
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole('heading', { name: 'Neha Gupta' })).toBeVisible();

  await page.goto('/');
  await page.getByRole('button', { name: 'Account: Neha Gupta' }).click();
  await page.getByRole('menuitem', { name: 'Log out' }).click();
  await expect(page.getByText('You are logged out. Your cart is saved.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Login' })).toBeVisible();
});

test('Google: client id comes from the server at runtime', async ({ request }) => {
  const res = await request.get('/api/auth/google/config');
  expect(res.ok()).toBe(true);
  expect(await res.json()).toEqual({ clientId: 'e2e-google-client' });
});

test('Google, existing account: signed straight in (KAN-174)', async ({ page }) => {
  await useFakeGoogle(page, 'mock-google-existing');
  await page.goto('/login?next=%2Faccount');
  await page.getByRole('button', { name: 'Continue with Google' }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole('heading', { name: 'Neha Gupta' })).toBeVisible();
});

test('Google, new account: verify a mobile by OTP, Google is linked to it (KAN-174)', async ({
  page
}) => {
  await useFakeGoogle(page); // mock-google-new: Asha Verma, new.google@example.com
  await page.goto('/login');
  await page.getByRole('button', { name: 'Continue with Google' }).click();
  await expect(
    page.getByText('Add your mobile number to finish signing in with Google.')
  ).toBeVisible();

  await requestOtp(page, randomMobile());
  await page.getByLabel('One-time code').fill('123456');
  await expect(page).toHaveURL(/\/complete-profile/);
});
