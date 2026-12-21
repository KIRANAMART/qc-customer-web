// Mock customer auth (KAN-168): local development, Playwright and the dev cluster until the
// backend auth API (KAN-162) is deployed. Never allowed with APP_ENV=production (config.ts).
// Same rules and error codes as qc-backend, in memory (one Node process).
//
// Test data:
//   OTP code 123456 always works; 000000 = expired; anything else = wrong (5 wrong = locked 15 min).
//   +91 90000 00000 = too many OTP requests, +91 90000 00001 = network error.
//   +91 98765 43210 = existing customer Neha Gupta (neha@example.com / Password1, profile done).
//   unverified@example.com / Password1 = email not confirmed yet.
//   Link tokens: "expired" = invalid link; verify "mock-verify:<email>", reset "mock-reset:<email>".
//   Google id tokens: "mock-google-existing" (Neha), "mock-google-new" (asks for a mobile).

import { AuthError } from '../errors';
import type {
  CustomerAuthAdapter,
  CustomerUser,
  GooglePhoneRequired,
  OtpSent,
  ProfileUpdate,
  SignInResult
} from '../types';

export const MOCK_OTP_CODE = '123456';
export const MOCK_PASSWORD = 'Password1';
export const MOCK_RATE_LIMITED_PHONE = '+919000000000';
export const MOCK_FAILING_PHONE = '+919000000001';

const ACCESS_TTL = 15 * 60;
const REFRESH_TTL = 30 * 24 * 60 * 60;
const OTP_TTL = 5 * 60;
const RESEND_AFTER = 30;
const MAX_RESENDS = 3;
const MAX_WRONG = 5;
const LOCK_SECONDS = 15 * 60;

interface MockCustomer extends CustomerUser {
  password: string | null;
}

interface OtpState {
  sentAt: number;
  resends: number;
  wrong: number;
  lockedUntil: number;
}

interface State {
  customers: Map<string, MockCustomer>;
  otps: Map<string, OtpState>;
  passwordFails: Map<string, { count: number; lockedUntil: number }>;
  access: Map<string, { customerId: string; expiresAt: number }>;
  refresh: Map<string, { customerId: string; expiresAt: number }>;
  googleLinks: Map<string, { email: string | null; name: string | null }>;
  nextId: number;
}

function seed(): State {
  const state: State = {
    customers: new Map(),
    otps: new Map(),
    passwordFails: new Map(),
    access: new Map(),
    refresh: new Map(),
    googleLinks: new Map(),
    nextId: 3
  };
  const neha: MockCustomer = {
    id: 'cus_mock_1',
    name: 'Neha Gupta',
    phone: '+919876543210',
    email: 'neha@example.com',
    emailVerified: true,
    hasPassword: true,
    googleLinked: true,
    profileCompleted: true,
    password: MOCK_PASSWORD
  };
  const unverified: MockCustomer = {
    id: 'cus_mock_2',
    name: 'Ravi Kumar',
    phone: null,
    email: 'unverified@example.com',
    emailVerified: false,
    hasPassword: true,
    googleLinked: false,
    profileCompleted: false,
    password: MOCK_PASSWORD
  };
  state.customers.set(neha.id, neha);
  state.customers.set(unverified.id, unverified);
  return state;
}

const globalState = globalThis as unknown as { qcCustomerMockAuth?: State };

function state(): State {
  globalState.qcCustomerMockAuth ??= seed();
  return globalState.qcCustomerMockAuth;
}

/** Tests only: start again from the seeded customers. */
export function resetMockAuth(): void {
  globalState.qcCustomerMockAuth = seed();
}

const now = () => Math.floor(Date.now() / 1000);
const iso = (unix: number) => new Date(unix * 1000).toISOString();
const token = (prefix: string) => `${prefix}${crypto.randomUUID().replaceAll('-', '')}`;

function publicUser(c: MockCustomer): CustomerUser {
  const { password: _password, ...user } = c;
  return { ...user };
}

function findBy(predicate: (c: MockCustomer) => boolean): MockCustomer | undefined {
  for (const c of state().customers.values()) if (predicate(c)) return c;
  return undefined;
}

function issue(customer: MockCustomer, isNewCustomer: boolean): SignInResult {
  const s = state();
  const t = now();
  const accessToken = token('mock_at_');
  const refreshToken = token('mock_rt_');
  s.access.set(accessToken, { customerId: customer.id, expiresAt: t + ACCESS_TTL });
  s.refresh.set(refreshToken, { customerId: customer.id, expiresAt: t + REFRESH_TTL });
  return {
    user: publicUser(customer),
    isNewCustomer,
    tokens: {
      accessToken,
      accessExpiresAt: t + ACCESS_TTL,
      refreshToken,
      refreshExpiresAt: t + REFRESH_TTL
    }
  };
}

function customerFor(accessToken: string): MockCustomer | null {
  const session = state().access.get(accessToken);
  if (!session || session.expiresAt <= now()) return null;
  return state().customers.get(session.customerId) ?? null;
}

function lockedFor(lockedUntil: number): number | null {
  const left = lockedUntil - now();
  return left > 0 ? left : null;
}

function emailOf(token: string, prefix: string): string {
  if (!token.startsWith(prefix))
    throw new AuthError('LINK_INVALID', {
      message: 'This link is invalid or has expired. Ask for a new one.'
    });
  return token.slice(prefix.length).toLowerCase();
}

export const mockAuthAdapter: CustomerAuthAdapter = {
  async requestOtp(phone): Promise<OtpSent> {
    if (phone === MOCK_FAILING_PHONE)
      throw new AuthError('SERVER_ERROR', { requestId: 'req_mock_7f3a91c2' });
    if (phone === MOCK_RATE_LIMITED_PHONE) {
      throw new AuthError('OTP_RESEND_LIMIT', {
        message: 'Too many codes asked for this number. Try again in 15 minutes.',
        retryAfter: 892
      });
    }
    const s = state();
    const t = now();
    const otp = s.otps.get(phone);
    if (otp) {
      const locked = lockedFor(otp.lockedUntil);
      if (locked)
        throw new AuthError('OTP_LOCKED', {
          message: 'Too many wrong codes. Try again in 15 minutes.',
          retryAfter: locked
        });
      const wait = otp.sentAt + RESEND_AFTER - t;
      if (wait > 0)
        throw new AuthError('OTP_RESEND_TOO_SOON', {
          message: `Wait ${wait} seconds before asking for a new code.`,
          retryAfter: wait
        });
      if (otp.resends >= MAX_RESENDS) {
        otp.lockedUntil = t + LOCK_SECONDS;
        throw new AuthError('OTP_RESEND_LIMIT', {
          message: 'Too many codes asked for this number. Try again in 15 minutes.',
          retryAfter: LOCK_SECONDS
        });
      }
      otp.resends += 1;
      otp.sentAt = t;
      otp.wrong = 0;
    } else {
      s.otps.set(phone, { sentAt: t, resends: 0, wrong: 0, lockedUntil: 0 });
    }
    const current = s.otps.get(phone)!;
    return {
      phone,
      expiresAt: iso(t + OTP_TTL),
      resendAvailableAt: iso(t + RESEND_AFTER),
      resendsLeft: MAX_RESENDS - current.resends
    };
  },

  async verifyOtp(phone, code, googleLinkToken): Promise<SignInResult> {
    const s = state();
    const otp = s.otps.get(phone);
    if (!otp)
      throw new AuthError('OTP_EXPIRED', { message: 'The code has expired. Ask for a new one.' });
    const locked = lockedFor(otp.lockedUntil);
    if (locked)
      throw new AuthError('OTP_LOCKED', {
        message: 'Too many wrong codes. Try again in 15 minutes.',
        retryAfter: locked
      });
    if (code === '000000' || otp.sentAt + OTP_TTL <= now()) {
      throw new AuthError('OTP_EXPIRED', { message: 'The code has expired. Ask for a new one.' });
    }
    if (code !== MOCK_OTP_CODE) {
      otp.wrong += 1;
      if (otp.wrong >= MAX_WRONG) {
        otp.lockedUntil = now() + LOCK_SECONDS;
        throw new AuthError('OTP_LOCKED', {
          message: 'Too many wrong codes. Try again in 15 minutes.',
          retryAfter: LOCK_SECONDS
        });
      }
      throw new AuthError('OTP_INVALID', {
        message: `The code is incorrect. ${MAX_WRONG - otp.wrong} attempts left.`
      });
    }
    s.otps.delete(phone);

    let customer = findBy((c) => c.phone === phone);
    const isNew = !customer;
    if (!customer) {
      customer = {
        id: `cus_mock_${s.nextId++}`,
        name: null,
        phone,
        email: null,
        emailVerified: false,
        hasPassword: false,
        googleLinked: false,
        profileCompleted: false,
        password: null
      };
      s.customers.set(customer.id, customer);
    }
    const link = googleLinkToken ? s.googleLinks.get(googleLinkToken) : undefined;
    if (link) {
      s.googleLinks.delete(googleLinkToken!);
      customer.googleLinked = true;
      customer.name ??= link.name;
      if (!customer.email && link.email) {
        customer.email = link.email;
        customer.emailVerified = true;
      }
    }
    return issue(customer, isNew);
  },

  async register({ name, email, password }) {
    const lower = email.toLowerCase();
    if (findBy((c) => c.email === lower)) {
      throw new AuthError('EMAIL_TAKEN', {
        message: 'This email already has an account. Sign in, or reset your password.'
      });
    }
    const s = state();
    const id = `cus_mock_${s.nextId++}`;
    s.customers.set(id, {
      id,
      name,
      phone: null,
      email: lower,
      emailVerified: false,
      hasPassword: true,
      googleLinked: false,
      profileCompleted: true,
      password
    });
  },

  async verifyEmail(linkToken) {
    const email = emailOf(linkToken, 'mock-verify:');
    const customer = findBy((c) => c.email === email);
    if (!customer)
      throw new AuthError('LINK_INVALID', {
        message: 'This link is invalid or has expired. Ask for a new one.'
      });
    customer.emailVerified = true;
  },

  async resendVerification() {
    // Always 202 (no account hints).
  },

  async login(email, password): Promise<SignInResult> {
    const lower = email.toLowerCase();
    const s = state();
    const fails = s.passwordFails.get(lower) ?? { count: 0, lockedUntil: 0 };
    const locked = lockedFor(fails.lockedUntil);
    if (locked) {
      throw new AuthError('ACCOUNT_LOCKED', {
        message: 'Too many wrong passwords. Try again in 15 minutes or reset your password.',
        retryAfter: locked
      });
    }
    const customer = findBy((c) => c.email === lower);
    if (!customer || customer.password !== password) {
      fails.count += 1;
      if (fails.count >= MAX_WRONG) {
        fails.count = 0;
        fails.lockedUntil = now() + LOCK_SECONDS;
      }
      s.passwordFails.set(lower, fails);
      throw new AuthError('INVALID_CREDENTIALS', {
        message: 'The email or password is incorrect.'
      });
    }
    if (!customer.emailVerified) {
      throw new AuthError('EMAIL_NOT_VERIFIED', {
        message: 'Confirm your email first: open the link we sent you, or ask for a new one.'
      });
    }
    s.passwordFails.delete(lower);
    return issue(customer, false);
  },

  async forgotPassword() {
    // Always 202 (no account hints).
  },

  async resetPassword(linkToken, password) {
    const email = emailOf(linkToken, 'mock-reset:');
    const customer = findBy((c) => c.email === email);
    if (!customer)
      throw new AuthError('LINK_INVALID', {
        message: 'This link is invalid or has expired. Ask for a new one.'
      });
    customer.password = password;
    customer.hasPassword = true;
    customer.emailVerified = true;
    // A reset signs out every device.
    for (const map of [state().access, state().refresh]) {
      for (const [key, value] of map) if (value.customerId === customer.id) map.delete(key);
    }
  },

  async google(idToken): Promise<SignInResult | GooglePhoneRequired> {
    if (idToken === 'mock-google-existing') {
      return issue(
        findBy((c) => c.email === 'neha@example.com')!,
        false
      );
    }
    if (idToken === 'mock-google-new') {
      const googleLinkToken = token('mock_gl_');
      const link = { email: 'new.google@example.com', name: 'Asha Verma' };
      state().googleLinks.set(googleLinkToken, link);
      return { status: 'phone_required', googleLinkToken, ...link };
    }
    throw new AuthError('GOOGLE_TOKEN_INVALID', { message: 'Google sign-in failed. Try again.' });
  },

  async refresh(refreshToken): Promise<SignInResult> {
    const s = state();
    const session = s.refresh.get(refreshToken);
    s.refresh.delete(refreshToken);
    const customer =
      session && session.expiresAt > now() ? s.customers.get(session.customerId) : undefined;
    if (!customer)
      throw new AuthError('INVALID_REFRESH_TOKEN', {
        message: 'Your session has ended. Sign in again.'
      });
    return issue(customer, false);
  },

  async logout(accessToken) {
    state().access.delete(accessToken);
  },

  async me(accessToken) {
    const customer = customerFor(accessToken);
    return customer ? publicUser(customer) : null;
  },

  async updateProfile(accessToken, input: ProfileUpdate) {
    const customer = customerFor(accessToken);
    if (!customer) throw new AuthError('UNAUTHENTICATED', { message: 'Sign in to continue.' });
    const email = input.email ? input.email.toLowerCase() : null;
    if (email && findBy((c) => c.email === email && c.id !== customer.id)) {
      throw new AuthError('EMAIL_TAKEN', {
        message: 'This email already has an account. Sign in, or reset your password.',
        fields: {
          email: 'This email is already used by another account. Use another or leave it empty.'
        }
      });
    }
    customer.name = input.name;
    if (email && email !== customer.email) {
      customer.email = email;
      customer.emailVerified = false;
    }
    customer.profileCompleted = true;
    return publicUser(customer);
  }
};
