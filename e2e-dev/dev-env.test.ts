import { describe, expect, it } from 'vitest';
import { decodeQuotedPrintable, lastLink, lastOtp, newTestMobile, newTestName } from './dev-env';

describe('customer dev e2e helpers (KAN-174)', () => {
  it('reads the newest OTP for one mobile from the SMS log', () => {
    const log = [
      '[2026-12-21] dev.INFO: SMS (log driver) {"to":"+916000000001","message":"111111 is your KiranaMart login code. It expires in 5 minutes."}',
      '[2026-12-21] dev.INFO: SMS (log driver) {"to":"+916000000002","message":"222222 is your KiranaMart login code."}',
      '[2026-12-21] dev.INFO: SMS (log driver) {"to":"+916000000001","message":"333333 is your KiranaMart login code."}'
    ].join('\n');
    expect(lastOtp(log, '6000000001')).toBe('333333');
    expect(lastOtp(log, '6000000002')).toBe('222222');
    expect(lastOtp(log, '6999999999')).toBeNull();
  });

  it('reads the newest verify / reset link from the quoted-printable mail log', () => {
    expect(decodeQuotedPrintable('https://shop.x/reset-password?token=3Dab=\ncd')).toBe(
      'https://shop.x/reset-password?token=abcd'
    );
    const log = [
      '<a href=3D"https://shop.x/verify-email?token=3Dold111">',
      'Reset: https://shop.x/reset-password?token=3Dres=',
      '111 and https://shop.x/verify-email?token=3Dnew222'
    ].join('\n');
    expect(lastLink(log, '/verify-email')).toBe('https://shop.x/verify-email?token=new222');
    expect(lastLink(log, '/reset-password')).toBe('https://shop.x/reset-password?token=res111');
    expect(lastLink('nothing', '/verify-email')).toBeNull();
  });

  it('makes valid test mobiles and letter-only names', () => {
    expect(newTestMobile()).toMatch(/^6\d{9}$/);
    expect(newTestName()).toMatch(/^Shopper [A-J][a-j]{5}$/);
  });
});
