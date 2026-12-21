import { describe, expect, it } from 'vitest';
import { getAuthMode, safeNextPath } from './config';

describe('auth config', () => {
  it('only redirects inside the site', () => {
    expect(safeNextPath('/checkout?step=2')).toBe('/checkout?step=2');
    expect(safeNextPath('https://evil.com')).toBe('/');
    expect(safeNextPath('//evil.com')).toBe('/');
    expect(safeNextPath('/\\evil.com')).toBe('/');
    expect(safeNextPath(undefined)).toBe('/');
  });

  it('mock by default, never in production', () => {
    expect(getAuthMode({})).toBe('mock');
    expect(getAuthMode({ AUTH_MODE: 'laravel', APP_ENV: 'production' })).toBe('laravel');
    expect(() => getAuthMode({ APP_ENV: 'production' })).toThrow(/not allowed/);
    expect(() => getAuthMode({ AUTH_MODE: 'other' })).toThrow();
  });
});
