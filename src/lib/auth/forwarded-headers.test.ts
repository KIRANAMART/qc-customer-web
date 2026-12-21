import { describe, expect, it } from 'vitest';
import { browserIp, forwardedHeadersFrom } from './forwarded-headers';

describe('forwarded headers', () => {
  it('takes the hop our ingress added (last), not a value the client sent', () => {
    expect(browserIp(new Headers({ 'x-forwarded-for': '1.2.3.4, 203.0.113.7' }))).toBe(
      '203.0.113.7'
    );
    expect(browserIp(new Headers({ 'x-forwarded-for': '2001:db8::1' }))).toBe('2001:db8::1');
  });

  it('falls back to X-Real-IP and ignores junk', () => {
    expect(browserIp(new Headers({ 'x-real-ip': '198.51.100.2' }))).toBe('198.51.100.2');
    expect(browserIp(new Headers({ 'x-forwarded-for': 'evil<script>' }))).toBeNull();
    expect(browserIp(new Headers())).toBeNull();
  });

  it('passes the browser IP and request id on', () => {
    const h = new Headers({ 'x-forwarded-for': '203.0.113.7', 'x-request-id': 'req_12345678' });
    expect(forwardedHeadersFrom(h)).toEqual({
      'X-Forwarded-For': '203.0.113.7',
      'X-Request-Id': 'req_12345678'
    });
    expect(forwardedHeadersFrom(new Headers())).toEqual({});
  });
});
