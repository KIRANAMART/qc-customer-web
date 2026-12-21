import { SiteFooter } from '@/features/home/components/site-footer';
import { SiteHeader } from '@/features/home/components/site-header';

// Login and account pages (KAN-168): same header/footer as the shop, never indexed.
export const metadata = { robots: { index: false, follow: false } };

export default function AccountLayout({ children }: { children: React.ReactNode }) {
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
