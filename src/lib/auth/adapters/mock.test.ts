import { beforeEach, describe, expect, it } from 'vitest';
import { MOCK_OTP_CODE, mockAuthAdapter as auth, resetMockAuth } from './mock';

beforeEach(() => resetMockAuth());

describe('mock customer auth (same rules as the backend)', () => {
  it('first OTP creates the account, the next one signs into it', async () => {
    await auth.requestOtp('+917000000001');
    const first = await auth.verifyOtp('+917000000001', MOCK_OTP_CODE);
    expect(first.isNewCustomer).toBe(true);
    await auth.requestOtp('+917000000001');
    const again = await auth.verifyOtp('+917000000001', MOCK_OTP_CODE);
    expect(again.isNewCustomer).toBe(false);
    expect(again.user.id).toBe(first.user.id);
  });

  it('resend waits 30 s; 5 wrong codes lock the number', async () => {
    await auth.requestOtp('+917000000002');
    await expect(auth.requestOtp('+917000000002')).rejects.toMatchObject({
      code: 'OTP_RESEND_TOO_SOON'
    });
    for (let i = 4; i >= 1; i--) {
      await expect(auth.verifyOtp('+917000000002', '111111')).rejects.toMatchObject({
        code: 'OTP_INVALID',
        message: `The code is incorrect. ${i} attempts left.`
      });
    }
    await expect(auth.verifyOtp('+917000000002', '111111')).rejects.toMatchObject({
      code: 'OTP_LOCKED'
    });
    await expect(auth.verifyOtp('+917000000002', MOCK_OTP_CODE)).rejects.toMatchObject({
      code: 'OTP_LOCKED'
    });
  });

  it('email login needs a confirmed email; profile email must be unique', async () => {
    await expect(auth.login('unverified@example.com', 'Password1')).rejects.toMatchObject({
      code: 'EMAIL_NOT_VERIFIED'
    });
    await expect(auth.login('neha@example.com', 'nope')).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS'
    });
    const neha = await auth.login('neha@example.com', 'Password1');
    expect(await auth.me(neha.tokens.accessToken)).toMatchObject({ name: 'Neha Gupta' });

    await auth.requestOtp('+917000000003');
    const other = await auth.verifyOtp('+917000000003', MOCK_OTP_CODE);
    await expect(
      auth.updateProfile(other.tokens.accessToken, { name: 'Asha', email: 'NEHA@example.com' })
    ).rejects.toMatchObject({ code: 'EMAIL_TAKEN' });
  });

  it('refresh rotates (old refresh token stops working); logout ends the access token', async () => {
    const s = await auth.login('neha@example.com', 'Password1');
    const r = await auth.refresh(s.tokens.refreshToken);
    await expect(auth.refresh(s.tokens.refreshToken)).rejects.toMatchObject({
      code: 'INVALID_REFRESH_TOKEN'
    });
    await auth.logout(r.tokens.accessToken);
    expect(await auth.me(r.tokens.accessToken)).toBeNull();
  });

  it('a new Google user links through OTP', async () => {
    const g = await auth.google('mock-google-new');
    expect(g).toMatchObject({ status: 'phone_required' });
    await auth.requestOtp('+917000000004');
    const s = await auth.verifyOtp(
      '+917000000004',
      MOCK_OTP_CODE,
      'googleLinkToken' in g ? g.googleLinkToken : null
    );
    expect(s.user).toMatchObject({ googleLinked: true, name: 'Asha Verma', emailVerified: true });
  });
});
