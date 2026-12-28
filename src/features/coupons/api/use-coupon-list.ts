import { useQuery } from '@tanstack/react-query';
import { useCustomer } from '@/features/auth/components/customer-provider';
import { useLocation } from '@/features/location/components/location-provider';
import { apiFetch } from '@/lib/api/client-fetch';
import type { CartCoupon } from '@/lib/coupons/types';

/** Coupons for this cart, whose item total is null while there is no bill. Another cart, place or customer has other ones. */
export function useCouponList(itemTotalPaise: number | null) {
  const { location } = useLocation();
  const customer = useCustomer();
  return useQuery({
    queryKey: ['cart-coupons', itemTotalPaise, location?.point ?? null, customer?.id ?? null],
    queryFn: async ({ signal }) =>
      (await apiFetch<{ coupons: CartCoupon[] }>('cart/coupons', { signal })).coupons
  });
}
