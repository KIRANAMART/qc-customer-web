import { tokens } from '@kiranamart/tokens';
import type { Metadata, Viewport } from 'next';
import { connection } from 'next/server';
import { getSiteConfig } from '@/config/site';
import { buildMetadata } from '@/lib/seo/build-metadata';
import { Providers } from './providers';
// Fonts named in @kiranamart/tokens (Plus Jakarta Sans + Noto Sans Devanagari for Hindi).
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource/noto-sans-devanagari';
import '../styles/globals.css';

export async function generateMetadata(): Promise<Metadata> {
  // Read SITE_URL / SITE_INDEXING per request, not at build time (one image for every env).
  await connection();
  const site = getSiteConfig();
  return {
    metadataBase: new URL(site.url),
    applicationName: site.name,
    title: { default: `${site.name}: groceries in minutes`, template: `%s | ${site.name}` },
    ...buildMetadata(site, { path: '/' })
  };
}

export const viewport: Viewport = {
  themeColor: tokens.colors.light.primary,
  width: 'device-width',
  initialScale: 1
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang='en-IN'>
      <body className='bg-background text-foreground min-h-dvh font-sans antialiased'>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
