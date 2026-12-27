import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockSearch } from '@/lib/search/adapters/mock';
import { recentSearches } from '@/lib/search/recent-searches';
import { parseListQuery } from '@/lib/shop/list-query';
import { locationState } from '@/test/location';
import { renderWithQuery } from '@/test/render-with-query';
import { SearchView } from './search-view';

const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
vi.mock('@/features/location/components/location-provider', () => ({
  useLocation: () => locationState
}));

beforeEach(() => window.localStorage.clear());
afterEach(() => vi.useRealTimers());

const extras = { popular: ['milk'], categories: [] };

async function show(words: string, address = '') {
  const query = parseListQuery(new URLSearchParams(address));
  const answer = await mockSearch.search(words, query, null);
  renderWithQuery(
    <SearchView
      words={words}
      query={query}
      result={{ kind: 'answer', ...answer, loadedAt: 1 }}
      {...extras}
    />
  );
}
const title = () => screen.getByRole('heading', { level: 1 }).textContent;
const cards = () => screen.getAllByRole('article').map((card) => card.textContent);

describe('SearchView', () => {
  it('results with categories, filter and sort; remembers the words', async () => {
    await show('milk');
    expect(title()).toBe('Results for "milk"');
    expect(screen.getByText('11 products')).toBeInTheDocument();
    const chips = within(screen.getByRole('navigation', { name: 'Category' }));
    expect(chips.getByRole('link', { name: 'All' })).toHaveAttribute('aria-current', 'true');
    expect(chips.getByRole('link', { name: 'Toned milk (5)' })).toHaveAttribute(
      'href',
      '/search?q=milk&category=toned-milk'
    );
    expect(screen.getByRole('button', { name: 'Filter' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Sort: Best match' })).not.toHaveLength(0);
    expect(recentSearches()).toEqual(['milk']);
  });

  it('a chosen category can be taken off, other filters stay', async () => {
    await show('milk', 'category=toned-milk&offer=1');
    const chip = screen.getByRole('link', { name: /^Toned milk/ });
    expect(chip).toHaveAttribute('aria-current', 'true');
    expect(chip).toHaveAttribute('href', '/search?q=milk&offer=1');
    expect(screen.getByRole('link', { name: /^Remove filter/ })).toHaveTextContent('On offer');
  });

  it('filters that hide everything are not "No results"', async () => {
    await show('milk', 'food=non_veg');
    expect(title()).toBe('Results for "milk"');
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'Nothing matches these filters'
    );
    expect(screen.getByRole('link', { name: 'Clear all filters' })).toHaveAttribute(
      'href',
      '/search?q=milk'
    );
  });

  it('says that it fixed the spelling and remembers the right word', async () => {
    await show('tomoto');
    expect(title()).toBe('Results for "tomato"');
    expect(screen.getByText(/We found nothing for "tomoto", so we searched for/)).toHaveTextContent(
      'tomato.'
    );
    expect(recentSearches()).toEqual(['tomato']);
  });

  it('explains a Hindi word', async () => {
    await show('aloo');
    expect(screen.getByText(/^Showing products for/)).toHaveTextContent(
      'Showing products for aloo and potato.'
    );
  });

  it('shows the size in the words, or says that it is not there', async () => {
    await show('atta 5 kg');
    expect(cards()[0]).toContain('5 kg');
    expect(screen.queryByText(/We don't have/)).not.toBeInTheDocument();
  });

  it('another size', async () => {
    await show('atta 3 kg');
    expect(screen.getByText(/^We don't have/)).toHaveTextContent("We don't have 3 kg near you.");
  });

  it('few results: no filters, and a row under its own heading', async () => {
    await show('ragi');
    expect(screen.queryByRole('button', { name: 'Filter' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'More from Flours' })).toBeInTheDocument();
  });

  it('all sold out', async () => {
    await show('lactose');
    expect(screen.getByText('Out of stock near you.')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'You can get these now' })).toBeInTheDocument();
  });

  it('nothing found: tips, and the words are not remembered', async () => {
    await show('dragon fruit jam');
    expect(title()).toBe('No results for "dragon fruit jam"');
    expect(screen.getByText('Check the spelling.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'milk' })).toHaveAttribute('href', '/search?q=milk');
    expect(recentSearches()).toEqual([]);
  });

  it('near words', async () => {
    await show('panner tikka');
    expect(
      within(screen.getByRole('list', { name: 'Did you mean' })).getByRole('link')
    ).toHaveAttribute('href', '/search?q=paneer');
    expect(screen.queryByText('Check the spelling.')).not.toBeInTheDocument();
  });

  it('sold in other areas', async () => {
    await show('red matta rice');
    expect(title()).toBe('Red matta rice is not sold near you');
    expect(screen.getByRole('region', { name: 'Similar products' })).toBeInTheDocument();
  });

  it('after too many searches the button waits', () => {
    vi.useFakeTimers();
    const query = parseListQuery({});
    renderWithQuery(
      <SearchView
        words='milk'
        query={query}
        result={{ kind: 'too-many', retryAfter: 2 }}
        {...extras}
      />
    );
    const button = screen.getByRole('button', { name: 'Try again' });
    expect(button).toBeDisabled();
    act(() => vi.advanceTimersByTime(1000));
    act(() => vi.advanceTimersByTime(1000));
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(refresh).toHaveBeenCalledOnce();
  });
});
