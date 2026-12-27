import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearRecentSearches,
  forgetSearch,
  onRecentSearches,
  recentSearches,
  rememberSearch
} from './recent-searches';

const DAY = 24 * 60 * 60 * 1000;

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('recent searches', () => {
  it('newest first, the same words once, at most 10', () => {
    for (let i = 1; i <= 12; i++) rememberSearch(`word ${i}`);
    expect(recentSearches()).toHaveLength(10);
    rememberSearch('WORD 5');
    expect(recentSearches().slice(0, 2)).toEqual(['WORD 5', 'word 12']);
    expect(recentSearches()).toHaveLength(10);
    rememberSearch('a');
    expect(recentSearches()[0]).toBe('WORD 5');
  });

  it('one or all can go, and all can come back', () => {
    rememberSearch('atta');
    rememberSearch('curd');
    forgetSearch('curd');
    expect(recentSearches()).toEqual(['atta']);
    const undo = clearRecentSearches();
    expect(recentSearches()).toEqual([]);
    expect(window.localStorage).toHaveLength(0);
    undo();
    expect(recentSearches()).toEqual(['atta']);
  });

  it('are gone after 90 days', () => {
    vi.useFakeTimers();
    rememberSearch('old');
    vi.setSystemTime(Date.now() + 91 * DAY);
    rememberSearch('new');
    expect(recentSearches()).toEqual(['new']);
  });

  it('tells who listens, and gives the same list until something changes', () => {
    const listener = vi.fn();
    const stop = onRecentSearches(listener);
    rememberSearch('atta');
    expect(listener).toHaveBeenCalledOnce();
    expect(recentSearches()).toBe(recentSearches());
    stop();
    rememberSearch('curd');
    expect(listener).toHaveBeenCalledOnce();
  });

  it('survives strange content and a browser that refuses storage', () => {
    window.localStorage.setItem('qc_recent_searches', '{"not":"a list"}');
    expect(recentSearches()).toEqual([]);
    window.localStorage.setItem('qc_recent_searches', 'broken');
    expect(recentSearches()).toEqual([]);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    expect(() => rememberSearch('atta')).not.toThrow();
  });
});
