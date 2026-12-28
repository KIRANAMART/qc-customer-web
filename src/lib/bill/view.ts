// Turns the quote of the backend into what the screens show. Runs on our server.
import { feesView } from './fee-text';
import type { BillView, FreeDeliveryView, Quote } from './types';

const orNull = (paise: number) => (paise > 0 ? paise : null);

export function billView({ bill, coupon, fees }: Quote): BillView {
  const discount = bill.coupon_discount_paise;
  return {
    itemTotalPaise: bill.item_total_paise,
    mrpTotalPaise: bill.mrp_total_paise > bill.item_total_paise ? bill.mrp_total_paise : null,
    coupon: coupon && discount > 0 ? { code: coupon.code, discountPaise: discount } : null,
    deliveryFeePaise: bill.delivery_fee_paise,
    smallCart:
      bill.small_cart_fee_paise > 0
        ? { feePaise: bill.small_cart_fee_paise, belowPaise: fees.small_cart?.below_paise ?? null }
        : null,
    handlingPaise: orNull(bill.handling_fee_paise),
    toPayPaise: bill.to_pay_paise,
    saving:
      bill.saving_paise > 0
        ? { paise: bill.saving_paise, offMrpPaise: orNull(bill.saving_paise - discount) }
        : null,
    fees: feesView(fees)
  };
}

export function freeDeliveryView({ bill, fees }: Quote): FreeDeliveryView | null {
  const { free_delivery_missing_paise: missingPaise, item_total_paise: itemTotalPaise } = bill;
  if (missingPaise === null || fees.free_from_paise === null || itemTotalPaise === 0) return null;
  return {
    missingPaise,
    itemTotalPaise,
    fromPaise: fees.free_from_paise,
    smallCartMissingPaise: bill.small_cart_fee_paise > 0 ? bill.small_cart_missing_paise : null
  };
}
