// Range of the mock shop (KAN-378): made-up prices, shops and makers from the wireframe CAT-W5.
import type { Drawing } from './mock-pictures';

export interface MockCategory {
  name: string;
  slug: string;
  drawing: Drawing;
  children?: MockCategory[];
}

const c = (
  name: string,
  slug: string,
  drawing: Drawing,
  children?: MockCategory[]
): MockCategory => ({ name, slug, drawing, children });

export const CATEGORIES: readonly MockCategory[] = [
  c('Fruits and vegetables', 'fruits-and-vegetables', 'veg', [
    c('Vegetables', 'vegetables', 'veg'),
    c('Fruits', 'fruits', 'veg')
  ]),
  c('Dairy, bread and eggs', 'dairy-bread-and-eggs', 'carton', [
    c('Milk', 'milk', 'carton', [
      c('Toned milk', 'toned-milk', 'carton'),
      c('Full cream', 'full-cream-milk', 'carton'),
      c('Flavoured', 'flavoured-milk', 'bottle'),
      c('Plant drinks', 'plant-drinks', 'carton')
    ]),
    c('Bread and buns', 'bread-and-buns', 'loaf'),
    c('Eggs', 'eggs', 'eggs'),
    c('Curd and yogurt', 'curd-and-yogurt', 'jar'),
    c('Paneer and cheese', 'paneer-and-cheese', 'pouch'),
    c('Butter and ghee', 'butter-and-ghee', 'box')
  ]),
  c('Atta, rice and dal', 'atta-rice-and-dal', 'bag', [
    c('Atta', 'atta', 'bag'),
    c('Rice', 'rice', 'bag'),
    c('Flours', 'flours', 'pouch')
  ]),
  c('Snacks and biscuits', 'snacks-and-biscuits', 'pouch', [
    c('Chips', 'chips', 'pouch'),
    c('Biscuits', 'biscuits', 'box')
  ]),
  c('Cold drinks and juices', 'cold-drinks-and-juices', 'bottle', [
    c('Soft drinks', 'soft-drinks', 'bottle'),
    c('Juices', 'juices', 'bottle')
  ]),
  c('Basic medicines', 'basic-medicines', 'box', [c('Pain relief', 'pain-relief', 'box')]),
  // Nothing in it is sold anywhere: empty, but its address works.
  c('Frozen food', 'frozen-food', 'box')
];

export interface MockSize {
  label: string;
  /** Rupees. */
  price: number;
  mrp: number | null;
  /** Rupees per unit, when it says more than the price. */
  unit: [number, 'kg' | '100 g' | 'l' | '100 ml' | 'piece'] | null;
  soldOut: boolean;
}

export interface MockProduct {
  number: number;
  name: string;
  brand: string | null;
  category: string;
  drawing: Drawing;
  food: 'veg' | 'non_veg' | null;
  sizes: MockSize[];
  /** Index into VENDORS when only that shop sells it. */
  vendor?: number;
  /** These shops sell it too, for a little more. */
  alsoVendors?: number[];
  country?: string;
  /** Not in the range of our stores, only on its own page. */
  notSold?: boolean;
  noPicture?: boolean;
}

export const VENDORS = [
  { name: 'Sharma Stores', minutes: 45 },
  { name: 'Daily Needs, HAL Road', minutes: 60 },
  { name: 'Nandi Dairy', minutes: 40 }
] as const;

/** "5 kg" -> 5000 g, so a price per kg can be worked out. */
function unitOf(label: string, price: number): MockSize['unit'] {
  const [, amount, unit] = /^([\d.]+) (kg|g|l|ml|pieces?)$/.exec(label) ?? [];
  const n = Number(amount);
  if (!n) return null;
  if (unit === 'kg' || unit === 'l') return [price / n, unit];
  if (unit === 'g' || unit === 'ml') return [(price / n) * 100, unit === 'g' ? '100 g' : '100 ml'];
  return n > 1 ? [price / n, 'piece'] : null;
}

/** "5 kg 219/245, 10 kg 425/480 out" */
function sizes(text: string): MockSize[] {
  return text.split(', ').map((part) => {
    const [, label, price, mrp, out] = /^(.+) (\d+)(?:\/(\d+))?( out)?$/.exec(part) ?? [];
    if (!label || !price) throw new Error(`Mock size "${part}"`);
    return {
      label,
      price: Number(price),
      mrp: mrp ? Number(mrp) : null,
      unit: unitOf(label, Number(price)),
      soldOut: out !== undefined
    };
  });
}

let next = 1;
function p(
  category: string,
  drawing: Drawing,
  name: string,
  brand: string | null,
  sizeText: string,
  more: Partial<MockProduct> = {}
): MockProduct {
  return {
    number: next++,
    category,
    drawing,
    name,
    brand,
    food: 'veg',
    sizes: sizes(sizeText),
    ...more
  };
}

export const PRODUCTS: readonly MockProduct[] = [
  p(
    'atta',
    'bag',
    'Sunrise Chakki Atta',
    'Sunrise',
    '1 kg 58/62, 5 kg 219/245, 10 kg 425/480 out',
    {
      alsoVendors: [0, 1]
    }
  ),
  p('atta', 'bag', 'Multigrain Atta', 'Sunrise', '1 kg 62/66, 5 kg 265/290'),
  p('rice', 'bag', 'Sona Masoori Rice', 'Kaveri', '1 kg 78/88, 5 kg 365/420'),
  p('flours', 'pouch', 'Ragi Flour', 'Kaveri', '1 kg 75/85'),
  p('flours', 'pouch', 'Besan', 'Sunrise', '500 g 62/70, 1 kg 118/135'),
  p('flours', 'pouch', 'Rice Flour', 'Kaveri', '1 kg 58/64'),
  p('flours', 'pouch', 'Maida', 'Sunrise', '1 kg 48/52'),
  p('flours', 'pouch', 'Sooji', 'Sunrise', '500 g 32/35, 1 kg 60/66'),
  // Vegetables and fruit: loose, no MRP
  p('vegetables', 'veg', 'Onion', null, '1 kg 34, 2 kg 66'),
  p('vegetables', 'veg', 'Tomato', null, '500 g 22, 1 kg 42'),
  p('vegetables', 'veg', 'Potato', null, '1 kg 30, 2 kg 58'),
  p('vegetables', 'veg', 'Carrot', null, '500 g 28'),
  p('fruits', 'veg', 'Banana', null, '6 pieces 38'),
  p('fruits', 'veg', 'Lemon', null, '4 pieces 20'),
  // Dairy, bread and eggs: more than one page of 24
  p('toned-milk', 'carton', 'Toned Milk', 'Morning Dew', '500 ml 28/28, 1 l 54/55'),
  p('toned-milk', 'pouch', 'Fresh Toned Milk', 'Kaveri', '500 ml 26/26, 1 l 51/51'),
  p('toned-milk', 'carton', 'Long Life Toned Milk', 'Morning Dew', '200 ml 18/18, 1 l 74/78'),
  p('toned-milk', 'bottle', 'Organic Toned Milk', 'Green Farm', '1 l 95/105'),
  p('toned-milk', 'carton', 'Double Toned Milk', 'Kaveri', '500 ml 25/25'),
  p('full-cream-milk', 'carton', 'Full Cream Milk', 'Morning Dew', '500 ml 35/35, 1 l 68/70'),
  p('full-cream-milk', 'bottle', 'Farm Cow Milk', 'Nandi', '500 ml 42/45', { vendor: 2 }),
  p('full-cream-milk', 'carton', 'Lactose Free Milk', 'Morning Dew', '250 ml 28/30 out'),
  p('flavoured-milk', 'bottle', 'Chocolate Milk', 'Morning Dew', '200 ml 38/40'),
  p('flavoured-milk', 'bottle', 'Kesar Milk', 'Morning Dew', '200 ml 36/40'),
  p('plant-drinks', 'carton', 'Soy Drink', 'Bel Vita', '1 l 210/250', { country: 'be' }),
  p('plant-drinks', 'carton', 'Almond Drink', 'Casa Verde', '1 l 249/299', { country: 'it' }),
  p('plant-drinks', 'carton', 'Oat Drink', 'Casa Verde', '1 l 239/275', { country: 'it' }),
  p('bread-and-buns', 'loaf', 'Whole Wheat Bread', 'Bakers Lane', '400 g 52/55'),
  p('bread-and-buns', 'loaf', 'Milk Bread', 'Bakers Lane', '400 g 45/48'),
  p('bread-and-buns', 'loaf', 'Burger Buns', 'Bakers Lane', '4 pieces 40/42'),
  p('eggs', 'eggs', 'Farm Fresh Brown Eggs', 'Green Farm', '6 pieces 66/75, 12 pieces 128/150', {
    food: 'non_veg'
  }),
  p('eggs', 'eggs', 'White Eggs', 'Green Farm', '6 pieces 48/54, 30 pieces 225/260', {
    food: 'non_veg'
  }),
  p('curd-and-yogurt', 'jar', 'Fresh Curd', 'Morning Dew', '400 g 35/36, 1 kg 78/82'),
  p('curd-and-yogurt', 'jar', 'Greek Yogurt', 'Green Farm', '100 g 45/50'),
  p('paneer-and-cheese', 'pouch', 'Fresh Paneer', 'Morning Dew', '200 g 89/95'),
  p('paneer-and-cheese', 'box', 'Cheese Slices', 'Morning Dew', '200 g 145/160'),
  p('butter-and-ghee', 'box', 'Salted Butter', 'Morning Dew', '100 g 60/62, 500 g 285/295'),
  p('butter-and-ghee', 'jar', 'Desi Ghee', 'Sharma', '500 ml 340/390', { vendor: 0 }),
  p('butter-and-ghee', 'jar', 'Cow Ghee', 'Green Farm', '500 ml 360/399, 1 l 699/780'),
  p('butter-and-ghee', 'box', 'Unsalted Butter', 'Morning Dew', '100 g 62/64'),
  p('chips', 'pouch', 'Classic Salted Chips', 'Cruncho', '52 g 18/20'),
  p('chips', 'pouch', 'Masala Chips', 'Cruncho', '52 g 18/20, 150 g 48/55'),
  p('biscuits', 'box', 'Butter Biscuits', 'Bakers Lane', '200 g 36/45'),
  p('biscuits', 'box', 'Oat Cookies', 'Bakers Lane', '150 g 65/75', { noPicture: true }),
  p('soft-drinks', 'bottle', 'Cola', 'Fizzy', '250 ml 20/20, 750 ml 40/45, 2 l 95/99'),
  p('soft-drinks', 'bottle', 'Lemon Soda', 'Fizzy', '750 ml 38/40'),
  p('juices', 'bottle', 'Mango Drink', 'Fruitful', '250 ml 25/28, 1 l 85/99'),
  p('juices', 'bottle', 'Orange Juice', 'Fruitful', '1 l 110/125'),
  p('juices', 'bottle', 'Coconut Water', 'Fruitful', '200 ml 45/50 out'),
  p('pain-relief', 'box', 'Pain Relief Balm', 'Example Pharma', '30 g 85/90', { food: null }),
  p('rice', 'bag', 'Red Matta Rice', 'Kaveri', '5 kg 410/450', { notSold: true })
];
