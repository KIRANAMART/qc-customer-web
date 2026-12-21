import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatSeconds, useCountdown } from './use-countdown';

describe('useCountdown', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-12-21T10:00:00Z') }));
  afterEach(() => vi.useRealTimers());

  it('counts down to the target and stops at 0', () => {
    const { result } = renderHook(() => useCountdown('2026-12-21T10:00:03Z'));
    expect(result.current).toBe(3);
    act(() => void vi.advanceTimersByTime(2000));
    expect(result.current).toBe(1);
    act(() => void vi.advanceTimersByTime(5000));
    expect(result.current).toBe(0);
  });

  it('is 0 without a target', () => {
    expect(renderHook(() => useCountdown(null)).result.current).toBe(0);
  });

  it('formats m:ss', () => {
    expect(formatSeconds(24)).toBe('0:24');
    expect(formatSeconds(892)).toBe('14:52');
  });
});
