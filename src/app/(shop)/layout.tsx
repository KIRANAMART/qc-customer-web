import { SiteFooter } from '@/features/home/components/site-footer';
import { SiteHeader } from '@/features/home/components/site-header';
import { ClosedStoreNotice } from '@/features/location/components/closed-store-notice';
import { LocationShell } from '@/features/location/components/location-shell';
import { LookingAroundNotice } from '@/features/location/components/looking-around-notice';

// Layout for all shopping pages (home now; category, product and cart later).
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <LocationShell askOnFirstVisit>
      <div className='flex min-h-dvh flex-col'>
        <SiteHeader />
        <LookingAroundNotice />
        <main id='main' className='flex-1'>
          {children}
        </main>
        <SiteFooter />
      </div>
      <ClosedStoreNotice />
    </LocationShell>
  );
}
