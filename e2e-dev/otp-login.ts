import { expect, type Page } from '@playwright/test';
import { waitForOtp } from './dev-env';

const lastOtpAt = new Map<string, { at: number; code: string }>();

/** Fills the login form (already on the page) with a mobile number and the code from the SMS log. */
export async function otpLogin(page: Page, mobile: string) {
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
