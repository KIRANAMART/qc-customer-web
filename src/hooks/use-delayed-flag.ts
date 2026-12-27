'use client';

import { useEffect, useState } from 'react';

/** True once `on` has been true for `ms`: fast answers don't flash a skeleton. */
export function useDelayedFlag(on: boolean, ms = 300): boolean {
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!on) return;
    const timer = setTimeout(() => setLate(true), ms);
    return () => {
      clearTimeout(timer);
      setLate(false);
    };
  }, [on, ms]);
  return on && late;
}
