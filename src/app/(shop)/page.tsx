import { redirect } from 'next/navigation';
import { HomeView } from '@/features/catalog/home/home-view';
import { getChosenLocation, isLookingAround } from '@/lib/location/current-location';
import { hasStore } from '@/lib/location/types';
import { loadHome } from '@/lib/shop/load';

export default async function HomePage() {
  // A place we still do not serve: say so first, unless the customer chose to look around (KAN-266).
  const location = await getChosenLocation();
  if (location && !hasStore(location.delivery) && !(await isLookingAround())) {
    redirect('/not-serviceable');
  }
  return <HomeView {...await loadHome()} />;
}
