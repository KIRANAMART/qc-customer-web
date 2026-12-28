// Coupons from qc-backend (KAN-443), rules in its docs/coupons.md.
import { backendClient, bearer, callBackend, type BackendOptions } from '@/lib/api/call-backend';
import { at } from '@/lib/shop/adapters/backend-params';
import type { CouponAdapter, CouponContext } from '../types';

/** A guest sends no token. */
const signedIn = ({ accessToken }: CouponContext) => (accessToken ? bearer(accessToken) : {});

export function createLaravelCoupons(options: BackendOptions = {}): CouponAdapter {
  return {
    async list(context) {
      const { data } = await callBackend(() =>
        backendClient(options).GET('/pricing/coupons', {
          ...signedIn(context),
          params: { query: { item_total_paise: context.itemTotalPaise }, header: at(context.point) }
        })
      );
      return data;
    },
    async check(code, context) {
      const { data } = await callBackend(() =>
        backendClient(options).POST('/pricing/coupons/check', {
          ...signedIn(context),
          params: { header: at(context.point) },
          body: { code, item_total_paise: context.itemTotalPaise }
        })
      );
      return data;
    }
  };
}
