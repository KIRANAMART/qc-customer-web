import { redirect } from 'next/navigation';
import { ComingSoon } from '@/features/home/components/coming-soon';
import { HomeHero } from '@/features/home/components/home-hero';
import { getChosenLocation, isLookingAround } from '@/lib/location/current-location';
import { hasStore } from '@/lib/location/types';

// Placeholder home (KAN-61). Real sections (categories, offers, products) come with the catalog module.
export default async function HomePage() {
  // A place we still do not serve: say so first, unless the customer chose to look around (KAN-266).
  const location = await getChosenLocation();
  if (location && !hasStore(location.delivery) && !(await isLookingAround())) {
    redirect('/not-serviceable');
  }
  return (
    <>
      <HomeHero />
      <ComingSoon />
    </>
  );
}
