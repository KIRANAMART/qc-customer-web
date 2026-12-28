import { describe, expect, it } from 'vitest';
import { pricedShop } from '@/test/priced-shop';
import { NO_FILTERS } from './list-query';
import { priceStepText, rupees, rupeesAndPaise, unitPriceText } from './money';
import { isSlug, productNumberFrom } from './paths';
import { chosenOffer, sellerKey, sellerName, sizeFromSlug, sizeSlug, vendorLine } from './product';

describe('money', () => {
  it('writes whole rupees short and paise with two digits', () => {
    expect(rupees(21900)).toBe('₹219');
    expect(rupees(4380)).toBe('₹43.80');
    expect(rupeesAndPaise(124_900)).toBe('₹1,249.00');
    expect(rupees(12345600)).toBe('₹1,23,456');
  });

  it('names price steps and unit prices', () => {
    expect(['0-4999', '5000-9999', '10000-'].map(priceStepText)).toEqual([
      'Under ₹50',
      '₹50 to ₹99',
      '₹100 and more'
    ]);
    const unit_price = { paise: 4380, per: 'kg', of_paise: 21_900 } as const;
    expect(unitPriceText({ unit_price }, { price_paise: 21_900 })).toBe('₹43.80 per kg');
    // The price is newer than the catalog, so its price per kg would be wrong.
    expect(unitPriceText({ unit_price }, { price_paise: 22_900 })).toBeNull();
    expect(unitPriceText({ unit_price: null }, { price_paise: 21_900 })).toBeNull();
  });
});

describe('addresses', () => {
  it('finds the number at the end of a product address', () => {
    expect(productNumberFrom('toned-milk-pr-000482')).toBe('PR-000482');
    expect(productNumberFrom('PR-000482')).toBe('PR-000482');
    expect(productNumberFrom('toned-milk')).toBeNull();
    expect(productNumberFrom('milk-pr-000482-old')).toBeNull();
  });

  it('knows a category slug', () => {
    expect(isSlug('dairy-bread-and-eggs')).toBe(true);
    for (const text of ['', '../orders', 'Milk', 'a--b', 'a/b']) expect(isSlug(text)).toBe(false);
  });
});

describe('sizes and sellers', () => {
  it('opens the size and seller of the link, else the default ones', async () => {
    const atta = await pricedShop.product('PR-000001', null);
    expect(atta.sizes.map(sizeSlug)).toEqual(['1-kg', '5-kg', '10-kg']);
    const five = sizeFromSlug(atta, '5-kg')!;
    expect(five.label).toBe('5 kg');
    expect(sizeFromSlug(atta, '99-kg')?.id).toBe(atta.shown_size_id);

    const [ours, vendor] = five.sellers;
    expect(chosenOffer(five, sellerKey(vendor!))).toBe(vendor);
    expect(chosenOffer(five, 'somebody')).toBe(five.seller);
    expect(chosenOffer({ ...five, seller: vendor! }, sellerKey(ours!))).toBe(ours);
    expect(sellerName(ours!)).toBe('KiranaMart Indiranagar');
    expect(sellerName(vendor!)).toBe('Sharma Stores');
  });

  it('names on a card only a vendor that brings it itself', async () => {
    const { products } = await pricedShop.category(
      'full-cream-milk',
      { sort: 'recommended', page: 1, filters: NO_FILTERS },
      null
    );
    const line = (name: string) => vendorLine(products.find((p) => p.name === name)!);
    expect(line('Farm Cow Milk')).toBe('Nandi Dairy, 40 min');
    expect(line('Full Cream Milk')).toBeNull();
  });
});
