import { describe, expect, it, vi } from 'vitest';
import { mockShop } from './adapters/mock';
import { keepMainCategories } from './main-categories';

const START = 1_000_000;

describe('keepMainCategories', () => {
  it('asks the backend once for five minutes, also for pages at the same time', async () => {
    const categories = vi.fn(mockShop.categories);
    const main = keepMainCategories(() => ({ categories }));
    const [first, second] = await Promise.all([main(START), main(START)]);
    expect(first).toEqual(second);
    await main(START + 299_000);
    expect(categories).toHaveBeenCalledTimes(1);
    await main(START + 300_000);
    expect(categories).toHaveBeenCalledTimes(2);
  });

  it('tries again after a failure', async () => {
    const categories = vi.fn(mockShop.categories).mockRejectedValueOnce(new Error('down'));
    const main = keepMainCategories(() => ({ categories }));
    await expect(main(START)).rejects.toThrow('down');
    expect((await main(START)).length).toBeGreaterThan(0);
  });
});
