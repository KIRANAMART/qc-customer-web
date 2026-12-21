'use client';

import { useEffect, useState } from 'react';

/** Whole seconds left until `until` (ISO string, Date or epoch ms); 0 when passed or null. Ticks every second. */
export function useCountdown(until: string | number | Date | null | undefined): number {
  const target = until == null ? null : new Date(until).getTime();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (target === null) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(() => {
      tick();
      if (Date.now() >= target) clearInterval(id);
    }, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [target]);

  return target === null ? 0 : Math.max(0, Math.ceil((target - now) / 1000));
}

/** 84 -> "1:24", 892 -> "14:52". */
export function formatSeconds(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Clock time in India, e.g. "10:42 AM", for "try again at". */
export function formatClock(date: Date): string {
  return date
    .toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata'
    })
    .toUpperCase();
}
