'use client';

import { useEffect, useRef } from 'react';

const AWAY_MS = 30_000;

/** Back in a tab that was hidden for a while: prices may be other ones. Never while someone reads. */
export function useReloadOnReturn(reload: () => void) {
  const leftAt = useRef<number | null>(null);
  useEffect(() => {
    const onChange = () => {
      if (document.visibilityState !== 'visible') {
        leftAt.current = Date.now();
        return;
      }
      if (leftAt.current !== null && Date.now() - leftAt.current >= AWAY_MS) reload();
      leftAt.current = null;
    };
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, [reload]);
}
