// Puts the prices we show (KAN-444) into what the catalog answers (KAN-372, KAN-373), with one more call
// for each page. The prices of the catalog are dropped here: they don't know the lowest price of 30 days.
import type { CatalogSearchAdapter, SearchAdapter } from '@/lib/search/types';
import { shownSize } from '@/lib/shop/product';
import type {
  CatalogAdapter,
  CatalogOffer,
  CatalogProduct,
  CatalogProductPage,
  Offer,
  ShopAdapter,
  ShopProduct,
  SizeWithSellers
} from '@/lib/shop/types';
import { loadPriceBook, type PriceBook } from './price-book';
import type { PriceAdapter } from './types';

function pricedOffer(book: PriceBook, sizeId: string, from: CatalogOffer): Offer {
  const { price_paise: of_paise, off_percent: _, unit_price: unit, ...offer } = from;
  return {
    ...offer,
    price: book(sizeId, offer.listing_id),
    unit_price: unit && { ...unit, of_paise }
  };
}

/** A card shows one size, so only that one is asked for. */
const shownId = (product: CatalogProduct) => shownSize(product)?.id ?? [];

function pricedProduct(book: PriceBook, product: CatalogProduct): ShopProduct {
  return {
    ...product,
    sizes: product.sizes.map(({ mrp_paise: _, seller, ...size }) => ({
      ...size,
      seller: pricedOffer(book, size.id, seller)
    }))
  };
}

function pricedSize(book: PriceBook, from: CatalogProductPage['sizes'][number]): SizeWithSellers {
  const { mrp_paise: _, seller, sellers, ...size } = from;
  return {
    ...size,
    seller: pricedOffer(book, size.id, seller),
    sellers: sellers.map((offer) => pricedOffer(book, size.id, offer))
  };
}

export function withPrices(shop: CatalogAdapter, prices: PriceAdapter): ShopAdapter {
  return {
    ...shop,
    async home(point) {
      const feed = await shop.home(point);
      const ids = feed.rows.flatMap(({ products }) => products.flatMap(shownId));
      const book = await loadPriceBook(prices, ids, point);
      return {
        ...feed,
        rows: feed.rows.map((row) => ({
          ...row,
          products: row.products.map((product) => pricedProduct(book, product))
        }))
      };
    },
    async category(slug, query, point, perPage) {
      const page = await shop.category(slug, query, point, perPage);
      const book = await loadPriceBook(prices, page.products.flatMap(shownId), point);
      return { ...page, products: page.products.map((product) => pricedProduct(book, product)) };
    },
    async product(number, point) {
      const page = await shop.product(number, point);
      const ids = [...page.sizes.map(({ id }) => id), ...page.similar.flatMap(shownId)];
      const book = await loadPriceBook(prices, ids, point);
      return {
        ...page,
        sizes: page.sizes.map((size) => pricedSize(book, size)),
        similar: page.similar.map((product) => pricedProduct(book, product))
      };
    }
  };
}

export function withSearchPrices(
  search: CatalogSearchAdapter,
  prices: PriceAdapter
): SearchAdapter {
  return {
    ...search,
    async search(words, query, point, perPage) {
      const page = await search.search(words, query, point, perPage);
      const { more } = page.details;
      const ids = [...page.products, ...(more?.products ?? [])].flatMap(shownId);
      const book = await loadPriceBook(prices, ids, point);
      const priced = (products: CatalogProduct[]) =>
        products.map((product) => pricedProduct(book, product));
      return {
        ...page,
        products: priced(page.products),
        details: { ...page.details, more: more && { ...more, products: priced(more.products) } }
      };
    }
  };
}
