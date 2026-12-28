// The category tree for "not found" pages. Next prepares those with EVERY category and product page, so
// without this each page would cost two backend calls, and a guest has 60 a minute (KAN-384).
// The tree is the same for everyone, so one answer serves all visitors for five minutes.
import type { CatalogAdapter, CategoryNode } from './types';

const KEEP_MS = 5 * 60_000;

export function keepMainCategories(shop: () => Pick<CatalogAdapter, 'categories'>) {
  let kept: { until: number; tree: Promise<CategoryNode[]> } | null = null;
  return (now = Date.now()): Promise<CategoryNode[]> => {
    if (kept && now < kept.until) return kept.tree;
    const mine = { until: now + KEEP_MS, tree: shop().categories() };
    kept = mine;
    // A failure must not stick: the next page tries again.
    mine.tree.catch(() => {
      if (kept === mine) kept = null;
    });
    return mine.tree;
  };
}
