// Drawn packages for the mock shop, so local work and tests need no photo storage.
import type { ShopImage } from '../types';

const DRAWINGS = {
  bag: '<path d="M18 10h18l3 10H15z"/><path d="M15 20h24c3 12 3 20 1 30H14c-2-10-2-18 1-30z"/><path d="M20 29h14v11H20z"/>',
  carton: '<path d="M18 14l5-7h13v7l4 8v28H18z"/><path d="M18 22h22M23 30h11v9H23z"/>',
  loaf: '<path d="M8 24c-3-9 5-13 19-13s22 4 19 13l-2 3v22H10V27z"/><path d="M19 20v8M27 19v8M35 20v8"/>',
  eggs: '<path d="M6 34h42l-4 16H10z"/><path d="M10 34c0-8 3-12 6-12s6 4 6 12M22 34c0-8 2-12 5-12s5 4 5 12M32 34c0-8 3-12 6-12s6 4 6 12"/>',
  jar: '<path d="M16 8h22v8H16z"/><path d="M14 16h26c2 3 3 6 3 10v24H11V26c0-4 1-7 3-10z"/><path d="M11 28h32v14H11z"/>',
  pouch: '<path d="M14 8h26v42H14zM14 14h26M14 44h26"/><circle cx="27" cy="29" r="7"/>',
  bottle: '<path d="M23 5h8v8l5 8v29H18V21l5-8z"/><path d="M18 28h18v12H18z"/>',
  box: '<path d="M8 20l7-8h31l-7 8zM8 20h31v26H8zM39 20l7-8v26l-7 8zM14 28h19v9H14z"/>',
  veg: '<circle cx="21" cy="33" r="13"/><circle cx="36" cy="38" r="10"/><path d="M22 20c0-6 4-10 9-12"/>',
  label: '<path d="M12 6h30v42H12z"/><path d="M18 15h18M18 22h18M18 29h12M18 36h18M18 42h9"/>'
} as const;

export type Drawing = keyof typeof DRAWINGS;

/** Four times as much room around the drawing as on a photo of a real pack. */
export function picture(drawing: Drawing, altText: string): ShopImage {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-13 -13 80 80" width="1200" height="1200"><g fill="none" stroke="#4b5a52" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${DRAWINGS[drawing]}</g></svg>`;
  const url = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  return { alt_text: altText, sizes: { thumb: url, card: url, full: url } };
}

/** An address without a picture behind it: shows "No picture yet". */
export const brokenPicture = (altText: string): ShopImage => ({
  alt_text: altText,
  sizes: { thumb: '/mock/none.webp', card: '/mock/none.webp', full: '/mock/none.webp' }
});
