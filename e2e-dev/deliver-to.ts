import { expect, type Page } from '@playwright/test';
import { DEV_BASE_URL } from './dev-env';
import type { STORE_POINT } from './test-store';

/** Chooses a place without the picker, which location.spec.ts tests. */
export async function deliverTo(page: Page, point: typeof STORE_POINT, area: string) {
  const res = await page.request.post('/api/location', {
    data: { point, place: { area, city: 'Lakshadweep', pincode: '682559' } },
    headers: { Origin: new URL(DEV_BASE_URL).origin }
  });
  expect(res.ok(), await res.text()).toBe(true);
}
