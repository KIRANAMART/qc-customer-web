import { ShopNavigation } from '@/features/catalog/navigation/shop-navigation';
import { ShopOutlet } from '@/features/catalog/navigation/shop-outlet';
import { SearchScreenProvider } from '@/features/search/field/search-screen-provider';
import { SiteFooter } from '@/features/home/components/site-footer';
import { SiteHeader } from '@/features/home/components/site-header';
import { ClosedStoreNotice } from '@/features/location/components/closed-store-notice';
import { LocationShell } from '@/features/location/components/location-shell';
import { LookingAroundNotice } from '@/features/location/components/looking-around-notice';

// Layout for all shopping pages (home, category, product, search; cart later). Header and footer hide on the
// phone while the page has its own bar (features/catalog/components/page-bar.tsx).
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <LocationShell askOnFirstVisit>
      <ShopNavigation>
        <SearchScreenProvider>
          <div className='group/shop flex min-h-dvh flex-col'>
            <SiteHeader />
            <LookingAroundNotice />
            <ClosedStoreNotice />
            <main id='main' className='flex-1'>
              <ShopOutlet>{children}</ShopOutlet>
            </main>
            <SiteFooter />
          </div>
        </SearchScreenProvider>
      </ShopNavigation>
    </LocationShell>
  );
}
