import { describe, expect, it } from 'vitest';
import { formatMobileDisplay, formatMobileInput, normaliseIndianMobile } from './indian-mobile';

describe('normaliseIndianMobile', () => {
  it.each([
    ['9876543210', '+919876543210'],
    ['98765 43210', '+919876543210'],
    ['+91 98765-43210', '+919876543210'],
    ['919876543210', '+919876543210'],
    ['09876543210', '+919876543210'],
    ['6000000000', '+916000000000']
  ])('accepts %s', (input, expected) => {
    expect(normaliseIndianMobile(input)).toBe(expected);
  });

  it.each(['12345 67890', '5876543210', '987654321', '98765432100', 'abc'])(
    'rejects %s',
    (input) => {
      expect(normaliseIndianMobile(input)).toBeNull();
    }
  );
});

describe('formatting', () => {
  it('groups 5 + 5 while typing and drops non-digits', () => {
    expect(formatMobileInput('98765')).toBe('98765');
    expect(formatMobileInput('987654a3210999')).toBe('98765 43210');
  });

  it('shows +91 numbers for people', () => {
    expect(formatMobileDisplay('+919876543210')).toBe('+91 98765 43210');
  });
});
