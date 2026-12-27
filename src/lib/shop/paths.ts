// Addresses of the shop pages. A category slug never changes; of a product only the number counts.

export const categoryPath = (slug: string) => `/category/${slug}`;

/** The backend's slug has the number at the end: "toned-milk-pr-000482". */
export const productPath = (slug: string) => `/product/${slug}`;

/** "toned-milk-pr-000482" -> "PR-000482"; null when there is no number. */
export function productNumberFrom(handle: string): string | null {
  const number = /(?:^|-)(pr-\d{6,9})$/i.exec(handle)?.[1];
  return number ? number.toUpperCase() : null;
}

/** Category slugs are small letters, digits and "-"; nothing else goes into a backend address. */
export const isSlug = (text: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(text);
