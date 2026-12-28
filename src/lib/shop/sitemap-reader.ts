// Addresses for /sitemap.xml: every category with something to buy and everything the main store sells,
// read category by category because the backend has no list of all products. A full read can take
// minutes (60 calls a minute are allowed), so it runs in the background, is kept for an hour, and the
// sitemap answers with what we have.
import { isApiError } from '@/lib/api/errors';
import { NO_FILTERS } from './list-query';
import type { CatalogAdapter } from './types';

const HOUR = 3_600_000;
const RETRY_AFTER_FAILURE = 5 * 60_000;
const PER_PAGE = 48;
/** A sitemap may have 50,000 addresses; the rest is for categories. */
const MAX_PRODUCTS = 45_000;
const MAX_WAITS = 30;

export interface SitemapSlugs {
  categories: string[];
  products: string[];
}

const sleep = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms).unref?.();
  });

export class SitemapReader {
  private slugs: SitemapSlugs = { categories: [], products: [] };
  private nextReadAt = 0;
  private reading: Promise<void> | null = null;

  constructor(
    private readonly shop: () => Pick<CatalogAdapter, 'categories' | 'category'>,
    private readonly wait: (ms: number) => Promise<void> = sleep
  ) {}

  /** Waits a few seconds at most: search engines give up on slow sitemaps. */
  async get(patienceMs = 5_000, now = Date.now()): Promise<SitemapSlugs> {
    if (!this.reading && now >= this.nextReadAt) {
      this.reading = this.read().finally(() => {
        this.reading = null;
      });
    }
    if (this.reading) await Promise.race([this.reading, sleep(patienceMs)]);
    return this.slugs;
  }

  private async read(): Promise<void> {
    const categories = new Set<string>();
    const products = new Set<string>();
    // The first read shows its progress; a later one replaces the old list only when it is complete.
    const first = this.slugs.categories.length === 0;
    const publish = () => {
      this.slugs = { categories: [...categories], products: [...products] };
    };
    try {
      for (const main of await this.shop().categories()) {
        for (let page = 1, last = 1; page <= last && products.size < MAX_PRODUCTS; page += 1) {
          const answer = await this.page(main.slug, page, PER_PAGE);
          last = answer.lastPage;
          if (answer.total > 0) categories.add(main.slug);
          for (const product of answer.products) products.add(product.slug);
          if (page === 1) {
            for (const { slug } of answer.details.sub_categories) categories.add(slug);
          }
          if (first) publish();
        }
        // The answer of a level 2 names its level 3 with something to buy.
        for (const second of main.children) {
          if (second.children.length === 0 || !categories.has(second.slug)) continue;
          const { details } = await this.page(second.slug, 1, 1);
          for (const { slug } of details.third_level) categories.add(slug);
        }
      }
      publish();
      this.nextReadAt = Date.now() + HOUR;
    } catch (error) {
      console.error('sitemap: reading the shop failed', error);
      this.nextReadAt = Date.now() + RETRY_AFTER_FAILURE;
    }
  }

  private async page(slug: string, page: number, perPage: number) {
    for (let waits = 0; ; waits += 1) {
      try {
        const query = { sort: 'newest', page, filters: NO_FILTERS } as const;
        return await this.shop().category(slug, query, null, perPage);
      } catch (error) {
        if (!isApiError(error, 'RATE_LIMITED') || waits >= MAX_WAITS) throw error;
        await this.wait((error.retryAfter ?? 60) * 1000);
      }
    }
  }
}
