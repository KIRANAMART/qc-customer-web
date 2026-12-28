'use client';

import { toast } from '@kiranamart/ui-web';

/** The one place behind "Continue". The checkout comes with KAN-85 (KAN-552) and opens here. */
export function useContinue(): () => void {
  return () => {
    toast('The checkout is not open yet.');
  };
}
