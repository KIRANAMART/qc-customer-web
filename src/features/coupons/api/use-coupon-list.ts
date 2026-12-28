import { useQuery } from '@tanstack/react-query';
import { useCustomer } from '@/features/auth/components/customer-provider';
import { useLocation } from '@/features/location/components/location-provider';
import { apiFetch } from '@/lib/api/client-fetch';
import type { CartCoupon } from '@/lib/coupons/types';

/** Coupons for this cart. Another cart, place or customer has other ones. */
export function useCouponList(itemTotalPaise: number) {
  const { location } = useLocation();
  const customer = useCustomer();
  return useQuery({
    queryKey: ['cart-coupons', itemTotalPaise, location?.point ?? null, customer?.id ?? null],
    queryFn: async ({ signal }) =>
      (await apiFetch<{ coupons: CartCoupon[] }>('cart/coupons', { signal })).coupons
  });
}
