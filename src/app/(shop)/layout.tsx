import { SiteFooter } from '@/features/home/components/site-footer';
import { SiteHeader } from '@/features/home/components/site-header';

// Layout for all shopping pages (home now; category, product and cart later).
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className='flex min-h-dvh flex-col'>
      <SiteHeader />
      <main id='main' className='flex-1'>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
