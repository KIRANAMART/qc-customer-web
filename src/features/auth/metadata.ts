import type { Metadata } from 'next';

/** Login and account pages are never indexed (also X-Robots-Tag from proxy.ts). */
export function accountPageMetadata(title: string): Metadata {
  return { title, robots: { index: false, follow: false } };
}
