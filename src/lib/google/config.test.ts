import { describe, expect, it, vi } from 'vitest';
import { googleClientId } from './config';
import { googleButtonWidth } from './identity-services';

describe('googleClientId', () => {
  it('is null when not set', () => {
    expect(googleClientId({})).toBeNull();
    expect(googleClientId({ GOOGLE_CLIENT_ID: '  ' })).toBeNull();
  });

  it('returns a Google web client id', () => {
    const id = '1234567890-abc123def.apps.googleusercontent.com';
    expect(googleClientId({ GOOGLE_CLIENT_ID: ` ${id} ` })).toBe(id);
  });

  it('turns Google sign-in off for a malformed id (outside tests)', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(googleClientId({ GOOGLE_CLIENT_ID: 'my-secret', APP_ENV: 'dev' })).toBeNull();
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });

  it('accepts any id in the test environment (fake Google in the smoke tests)', () => {
    expect(googleClientId({ GOOGLE_CLIENT_ID: 'e2e-client', APP_ENV: 'test' })).toBe('e2e-client');
  });
});

describe('googleButtonWidth', () => {
  it('keeps Google button widths in 200..400 px', () => {
    expect(googleButtonWidth(0)).toBe(400);
    expect(googleButtonWidth(150)).toBe(200);
    expect(googleButtonWidth(320.4)).toBe(320);
    expect(googleButtonWidth(900)).toBe(400);
  });
});
