import { describe, expect, it } from 'vitest';
import { emailLoginSchema } from './email-login';
import { verifyOtpSchema } from './otp';
import { requestOtpSchema, PHONE_MESSAGE } from './phone';
import { profileSchema, NAME_MESSAGE } from './profile';
import { registerSchema } from './register';
import { resetPasswordFormSchema } from './reset-password';

describe('auth schemas', () => {
  it('normalises the mobile number for the backend', () => {
    expect(requestOtpSchema.parse({ phone: '98765 43210' })).toEqual({ phone: '+919876543210' });
    const bad = requestOtpSchema.safeParse({ phone: '12345 67890' });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues[0]?.message).toBe(PHONE_MESSAGE);
  });

  it('needs a 6 digit code', () => {
    expect(verifyOtpSchema.safeParse({ phone: '9876543210', code: '12345' }).success).toBe(false);
    expect(verifyOtpSchema.parse({ phone: '9876543210', code: '123456' }).phone).toBe(
      '+919876543210'
    );
  });

  it('lower-cases the email', () => {
    expect(emailLoginSchema.parse({ email: ' Neha@Example.com ', password: 'x' }).email).toBe(
      'neha@example.com'
    );
  });

  it('password needs 8+ with a letter and a number', () => {
    const base = { name: 'Neha', email: 'n@example.com' };
    expect(registerSchema.safeParse({ ...base, password: 'abcdefgh' }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, password: '12345678' }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, password: 'abc1' }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, password: 'abcdefg1' }).success).toBe(true);
  });

  it('reset needs matching passwords', () => {
    const r = resetPasswordFormSchema.safeParse({ password: 'abcdefg1', confirm: 'abcdefg2' });
    expect(r.error?.issues[0]?.path).toEqual(['confirm']);
  });

  it('profile: name required, empty email becomes null', () => {
    expect(profileSchema.parse({ name: ' Neha Gupta ', email: '' })).toEqual({
      name: 'Neha Gupta',
      email: null
    });
    expect(profileSchema.safeParse({ name: 'N', email: '' }).error?.issues[0]?.message).toBe(
      NAME_MESSAGE
    );
    expect(profileSchema.safeParse({ name: 'Neha', email: 'nope' }).success).toBe(false);
  });
});
