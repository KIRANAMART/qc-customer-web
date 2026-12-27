import { describe, expect, it } from 'vitest';
import { authRedirectFor, isNoindexPath, isProtectedPath } from './guard';

const base = {
  search: '',
  method: 'GET',
  hasAccessToken: false,
  hasSessionFlag: false,
  refreshPaused: false
};

describe('authRedirectFor', () => {
  it('sends a signed-out visitor of an account page to login with next', () => {
    expect(authRedirectFor({ ...base, pathname: '/account', search: '?tab=1' })).toBe(
      '/login?next=%2Faccount%3Ftab%3D1'
    );
    expect(authRedirectFor({ ...base, pathname: '/complete-profile' })).toBe(
      '/login?next=%2Fcomplete-profile'
    );
  });

  it('refreshes an expired access token first when the session flag is there', () => {
    expect(authRedirectFor({ ...base, pathname: '/account', hasSessionFlag: true })).toBe(
      '/api/auth/refresh?next=%2Faccount'
    );
    expect(authRedirectFor({ ...base, pathname: '/', hasSessionFlag: true })).toBe(
      '/api/auth/refresh?next=%2F'
    );
  });

  it('does not ask again right after the backend could not renew the session', () => {
    const paused = { ...base, hasSessionFlag: true, refreshPaused: true };
    expect(authRedirectFor({ ...paused, pathname: '/' })).toBeNull();
    expect(authRedirectFor({ ...paused, pathname: '/login' })).toBeNull();
    expect(authRedirectFor({ ...paused, pathname: '/account' })).toBe(
      '/login?next=%2Faccount&reason=unavailable'
    );
  });

  it('lets guests use shop and login pages, and never touches API calls', () => {
    expect(authRedirectFor({ ...base, pathname: '/' })).toBeNull();
    expect(authRedirectFor({ ...base, pathname: '/login' })).toBeNull();
    expect(authRedirectFor({ ...base, pathname: '/api/auth/me', hasSessionFlag: true })).toBeNull();
    expect(authRedirectFor({ ...base, pathname: '/account', method: 'POST' })).toBeNull();
    expect(authRedirectFor({ ...base, pathname: '/account', hasAccessToken: true })).toBeNull();
  });

  it('knows protected and noindex paths', () => {
    expect(isProtectedPath('/accounts')).toBe(false);
    expect(isProtectedPath('/account/orders')).toBe(true);
    expect(isNoindexPath('/login')).toBe(true);
    expect(isNoindexPath('/not-serviceable')).toBe(true);
    expect(isNoindexPath('/')).toBe(false);
  });
});
