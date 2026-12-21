// Customer auth types (KAN-168). The browser never sees tokens: only `CustomerUser` and
// non-secret flags come back from our /api/auth/* route handlers.

export interface CustomerUser {
  id: string;
  name: string | null;
  /** +91XXXXXXXXXX, or null for an email/Google account until a mobile is verified. */
  phone: string | null;
  email: string | null;
  emailVerified: boolean;
  hasPassword: boolean;
  googleLinked: boolean;
  /** False until "complete profile" was saved once (it can be skipped). */
  profileCompleted: boolean;
}

export interface AuthTokens {
  accessToken: string;
  /** Unix seconds. */
  accessExpiresAt: number;
  refreshToken: string;
  /** Unix seconds. */
  refreshExpiresAt: number;
}

export interface SignInResult {
  user: CustomerUser;
  tokens: AuthTokens;
  /** This sign-in created the account: show "complete profile". */
  isNewCustomer: boolean;
}

export interface OtpSent {
  phone: string;
  /** ISO time the code stops working (5 min). */
  expiresAt: string;
  /** ISO time from which "Resend OTP" is allowed (30 s). */
  resendAvailableAt: string;
  resendsLeft: number;
}

/** New Google user: the app must verify a mobile (OTP) with this token to finish. */
export interface GooglePhoneRequired {
  status: 'phone_required';
  googleLinkToken: string;
  email: string | null;
  name: string | null;
}

export interface ProfileUpdate {
  name: string;
  email?: string | null;
}

/**
 * One adapter per auth backend: `mock` (local, e2e, dev until the backend is deployed) and
 * `laravel` (qc-backend /customer/v1/auth, KAN-162). Every method throws `AuthError` on failure.
 */
export interface CustomerAuthAdapter {
  requestOtp(phone: string): Promise<OtpSent>;
  verifyOtp(phone: string, code: string, googleLinkToken?: string | null): Promise<SignInResult>;
  register(input: { name: string; email: string; password: string }): Promise<void>;
  verifyEmail(token: string): Promise<void>;
  resendVerification(email: string): Promise<void>;
  login(email: string, password: string): Promise<SignInResult>;
  forgotPassword(email: string): Promise<void>;
  resetPassword(token: string, password: string): Promise<void>;
  google(idToken: string): Promise<SignInResult | GooglePhoneRequired>;
  refresh(refreshToken: string): Promise<SignInResult>;
  logout(accessToken: string): Promise<void>;
  /** The user for a valid access token, or null. */
  me(accessToken: string): Promise<CustomerUser | null>;
  updateProfile(accessToken: string, input: ProfileUpdate): Promise<CustomerUser>;
}
