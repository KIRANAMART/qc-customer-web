import { describe, expect, it } from 'vitest';
import { getSiteConfig } from '@/config/site';
import { buildMetadata } from './build-metadata';

const site = getSiteConfig({ SITE_URL: 'https://shop.example.test', SITE_INDEXING: 'true' });

describe('buildMetadata', () => {
  it('sets an absolute canonical URL and matching Open Graph url', () => {
    const meta = buildMetadata(site, { title: 'Fruits', path: '/c/fruits' });
    expect(meta.alternates?.canonical).toBe('https://shop.example.test/c/fruits');
    expect(meta.openGraph).toMatchObject({
      url: 'https://shop.example.test/c/fruits',
      title: 'Fruits'
    });
    expect(meta.title).toBe('Fruits');
  });

  it('uses the site description when the page has none', () => {
    expect(buildMetadata(site, { path: '/' }).description).toBe(site.description);
  });

  it('asks search engines not to index when indexing is off', () => {
    const hidden = getSiteConfig({ SITE_URL: 'https://dev.example.test' });
    expect(buildMetadata(hidden, { path: '/' }).robots).toEqual({ index: false, follow: false });
    expect(buildMetadata(site, { path: '/' }).robots).toEqual({ index: true, follow: true });
  });
});
