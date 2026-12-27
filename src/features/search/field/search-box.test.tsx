import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockSearch } from '@/lib/search/adapters/mock';
import { rememberSearch } from '@/lib/search/recent-searches';
import { stubApi } from '@/test/api-server';
import { INDIRANAGAR, locationState } from '@/test/location';
import { jsonResponse, renderWithQuery } from '@/test/render-with-query';
import { SearchBox } from './search-box';

const { go, address } = vi.hoisted(() => ({
  go: vi.fn(),
  address: { path: '/', query: '' }
}));
vi.mock('next/navigation', () => ({
  usePathname: () => address.path,
  useSearchParams: () => new URLSearchParams(address.query),
  useRouter: () => ({})
}));
vi.mock('@/features/location/components/location-provider', () => ({
  useLocation: () => locationState
}));
vi.mock('@/features/catalog/navigation/shop-navigation', () => ({
  useShopNavigation: () => ({ go, pending: null, hasHistory: () => false })
}));

const field = () => screen.getByRole<HTMLInputElement>('combobox', { name: 'Search products' });
const type = (text: string) => fireEvent.change(field(), { target: { value: text } });
const press = (key: string) => fireEvent.keyDown(field(), { key });
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
/** The pause after typing, then the answer and its place on the page. */
async function answered() {
  await wait(301);
  for (let i = 0; i < 4; i++) await wait(1);
}
const asked = (calls: { route: string }[]) =>
  calls.map(({ route }) => route).filter((route) => route.includes('suggestions'));

async function show(answers: Parameters<typeof stubApi>[0] = {}) {
  const suggest = async (q: string) => jsonResponse(200, await mockSearch.suggestions(q, null));
  const calls = stubApi({
    'GET shop/search/popular': jsonResponse(200, { words: ['milk', 'bread'] }),
    'GET shop/search/suggestions?q=mil': await suggest('mil'),
    'GET shop/search/suggestions?q=milk': await suggest('milk'),
    'GET shop/search/suggestions?q=tomoto': await suggest('tomoto'),
    'GET shop/search/suggestions?q=dragon': await suggest('dragon'),
    ...answers
  });
  renderWithQuery(<SearchBox />);
  return calls;
}

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
  Object.assign(address, { path: '/', query: '' });
  locationState.location = INDIRANAGAR;
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.checkVisibility = () => true;
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  go.mockReset();
});

describe('SearchBox', () => {
  it('asks once, 300 ms after the last key, from 2 letters', async () => {
    const calls = await show();
    type('m');
    await wait(1000);
    expect(asked(calls)).toEqual([]);
    type('mi');
    await wait(200);
    type('mil');
    await wait(299);
    expect(asked(calls)).toEqual([]);
    await answered();
    expect(asked(calls)).toEqual(['GET shop/search/suggestions?q=mil']);
    expect(screen.getByRole('listbox', { name: 'Suggestions' })).toBeInTheDocument();
    expect(field()).toHaveAttribute('aria-expanded', 'true');
  });

  it('cancels the call for older letters', async () => {
    const signals: AbortSignal[] = [];
    await show();
    vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
      if (url.includes('suggestions')) signals.push(init.signal!);
      return new Promise(() => {});
    });
    type('mil');
    await wait(301);
    type('milk');
    await wait(301);
    expect(signals.map((signal) => signal.aborted)).toEqual([true, false]);
  });

  it('arrow keys choose, the field shows the words, Enter opens', async () => {
    await show();
    type('mil');
    await answered();
    const options = screen.getAllByRole('option');
    press('ArrowDown');
    expect(field().value).toBe('milk');
    expect(options[0]).toHaveAttribute('aria-selected', 'true');
    expect(field()).toHaveAttribute('aria-activedescendant', options[0]!.id);
    press('ArrowUp');
    expect(field().value).toBe('mil');
    press('ArrowUp');
    expect(options.at(-1)).toHaveAttribute('aria-selected', 'true');
    press('ArrowDown');
    press('ArrowDown');
    press('Enter');
    expect(go).toHaveBeenCalledWith('/search?q=milk', { kind: 'search', words: 'milk' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('Escape closes and gives back what was typed', async () => {
    await show();
    type('mil');
    await answered();
    press('ArrowDown');
    press('Escape');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(field().value).toBe('mil');
    expect(field()).toHaveFocus();
  });

  it('Enter searches what was typed without waiting for suggestions', async () => {
    await show();
    type('  Toned   milk ');
    press('Enter');
    expect(go).toHaveBeenCalledWith('/search?q=Toned+milk', {
      kind: 'search',
      words: 'Toned milk'
    });
  });

  it('"/" jumps to the field, but not while writing somewhere else', async () => {
    await show();
    const other = document.body.appendChild(document.createElement('input'));
    fireEvent.keyDown(other, { key: '/' });
    expect(field()).not.toHaveFocus();
    other.remove();
    fireEvent.keyDown(document.body, { key: '/' });
    expect(field()).toHaveFocus();
    await wait(1);
    expect(screen.getByRole('link', { name: 'bread' })).toBeInTheDocument();
  });

  it('shows recent searches, which can be removed and brought back', async () => {
    for (const words of ['atta', 'curd']) rememberSearch(words);
    await show();
    fireEvent.click(field());
    const recent = () => screen.getByRole('region', { name: 'Recent searches' });
    expect(
      within(recent())
        .getAllByRole('link')
        .map((a) => a.textContent)
    ).toEqual(['curd', 'atta']);
    fireEvent.click(screen.getByRole('button', { name: 'Remove curd' }));
    expect(screen.queryByRole('link', { name: 'curd' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(screen.getByRole('status')).toHaveTextContent('Recent searches cleared.');
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(within(recent()).getByRole('link', { name: 'atta' })).toBeInTheDocument();
    // The button is gone, the panel is not.
    expect(field()).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    await wait(6001);
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
  });

  it('says when it is not sure, and when there is nothing', async () => {
    await show();
    type('tomoto');
    await answered();
    expect(screen.getByRole('group', { name: 'Did you mean' })).toHaveTextContent('tomato');
    type('dragon');
    await answered();
    expect(screen.getByText('No suggestions for "dragon".')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Search for "dragon"' })).toHaveAttribute(
      'href',
      '/search?q=dragon'
    );
  });

  it('can still search when suggestions fail', async () => {
    await show({
      'GET shop/search/suggestions?q=mil': jsonResponse(429, { code: 'RATE_LIMITED' })
    });
    type('mil');
    await answered();
    expect(screen.getByRole('status')).toHaveTextContent("We can't show suggestions right now.");
    expect(screen.getByRole('link', { name: 'Search for "mil"' })).toBeInTheDocument();
    // The next letter tries again.
    type('milk');
    await answered();
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('does not ask without internet', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const calls = await show();
    type('mil');
    await wait(1000);
    expect(screen.getByRole('alert')).toHaveTextContent("You're offline.");
    expect(asked(calls)).toEqual([]);
  });

  it('without a location says whose prices these are', async () => {
    locationState.location = null;
    await show();
    type('mil');
    await answered();
    expect(screen.getByText('Prices are for Indiranagar, Bengaluru.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Set location' }));
    expect(locationState.openPicker).toHaveBeenCalled();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('keeps the words on their results page only', async () => {
    Object.assign(address, { path: '/search', query: 'q=atta' });
    await show();
    expect(field().value).toBe('atta');
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(field().value).toBe('');
    expect(field()).toHaveFocus();
  });
});
