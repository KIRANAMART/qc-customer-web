import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { NotServiceablePanel } from '@/features/location/components/not-serviceable-panel';
import { NOTIFY_COOKIE, parseNotified } from '@/lib/location/cookies';
import { getChosenLocation } from '@/lib/location/current-location';
import { hasStore } from '@/lib/location/types';

export const metadata = {
  title: 'Not delivering here yet',
  robots: { index: false, follow: false }
};

// STR-W4.3. Only for a chosen place without a store; everyone else belongs in the shop.
export default async function NotServiceablePage() {
  const location = await getChosenLocation();
  if (!location || hasStore(location.delivery)) redirect('/');
  const notified = parseNotified((await cookies()).get(NOTIFY_COOKIE)?.value);
  const { pincode } = location.place;
  return (
    <NotServiceablePanel
      location={location}
      alreadyAsked={pincode !== null && notified.includes(pincode)}
    />
  );
}
