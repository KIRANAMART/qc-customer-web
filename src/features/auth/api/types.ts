// What our /api/auth/* route handlers send to the browser (never tokens).
import type { CustomerUser, GooglePhoneRequired, OtpSent } from '@/lib/auth/types';

export type { CustomerUser, GooglePhoneRequired, OtpSent };

export interface SessionResponse {
  user: CustomerUser;
  isNewCustomer: boolean;
}
