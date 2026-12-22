import { describe, expect, it } from 'vitest';
import { requestIdFrom, securityHeaders } from './headers';

describe('securityHeaders', () => {
  it('always sends the basic headers', () => {
    const headers = securityHeaders('local');
    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['X-Frame-Options']).toBe('DENY');
    // The location picker needs geolocation on our own pages (KAN-266), nothing else gets it.
    expect(headers['Permissions-Policy']).toBe(
      'camera=(), microphone=(), geolocation=(self), payment=()'
    );
    expect(headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
  });

  it('adds HSTS only on staging and production', () => {
    expect(securityHeaders('local')['Strict-Transport-Security']).toBeUndefined();
    expect(securityHeaders('dev')['Strict-Transport-Security']).toBeUndefined();
    expect(securityHeaders('staging')['Strict-Transport-Security']).toContain('max-age=');
    expect(securityHeaders('production')['Strict-Transport-Security']).toContain('max-age=');
  });
});

describe('requestIdFrom', () => {
  it('keeps a safe incoming id', () => {
    expect(requestIdFrom(new Headers({ 'x-request-id': 'req_01ABCDEF' }))).toBe('req_01ABCDEF');
  });

  it('replaces a missing or unsafe id with a new UUID', () => {
    const uuid = /^[0-9a-f-]{36}$/;
    expect(requestIdFrom(new Headers())).toMatch(uuid);
    expect(requestIdFrom(new Headers({ 'x-request-id': '<script>' }))).toMatch(uuid);
  });
});
