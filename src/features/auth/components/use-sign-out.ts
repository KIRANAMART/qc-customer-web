'use client';

import { toast } from '@kiranamart/ui-web';
import { useRouter } from 'next/navigation';
import { clearRecentSearches } from '@/lib/search/recent-searches';
import { useLogout } from '../api/use-logout';

/**
 * Log out of this device (no confirm, W5.4). `stay`: remain on the page as a guest with a toast
 * (desktop menu); otherwise go to /logged-out (phone account page).
 */
export function useSignOut(mode: 'stay' | 'page') {
  const router = useRouter();
  const logout = useLogout();

  async function signOut() {
    try {
      await logout.mutateAsync();
    } catch {
      // Cookies may still be there: the page reload below shows the real state.
    }
    // The next person on this device does not see what was searched (KAN-379).
    clearRecentSearches();
    if (mode === 'stay') {
      toast.success('You are logged out. Your cart is saved.');
      router.refresh();
    } else {
      router.push('/logged-out');
      router.refresh();
    }
  }

  return { signOut, pending: logout.isPending };
}
