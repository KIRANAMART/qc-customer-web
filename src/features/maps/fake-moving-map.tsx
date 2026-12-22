'use client';

import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { metresPerPixel, movePoint, toPixels } from './projection';
import type { MovingMapProps } from './types';

const ARROWS: Record<string, [x: number, y: number]> = {
  ArrowUp: [0, -20],
  ArrowDown: [0, 20],
  ArrowLeft: [-20, 0],
  ArrowRight: [20, 0]
};
const TILE = 240;

/** Drawn stand-in for a real map (MAP_PROVIDER=fake): distances are right, the streets are not. */
export function FakeMovingMap({ centre, zoom: startZoom, onMove, accuracyMetres }: MovingMapProps) {
  const pattern = useId();
  const [zoom, setZoom] = useState(startZoom);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const offset = toPixels(centre, zoom);

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!drag.current) return;
    const x = drag.current.x - e.clientX;
    const y = drag.current.y - e.clientY;
    if (x === 0 && y === 0) return;
    drag.current = { x: e.clientX, y: e.clientY };
    onMove(movePoint(centre, x, y, zoom));
  };
  const stop = () => {
    drag.current = null;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const step = ARROWS[e.key];
    if (step) onMove(movePoint(centre, step[0], step[1], zoom));
    else if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(19, z + 1));
    else if (e.key === '-') setZoom((z) => Math.max(12, z - 1));
    else return;
    e.preventDefault();
  };

  const diameter = accuracyMetres
    ? (2 * accuracyMetres) / metresPerPixel(centre.latitude, zoom)
    : 0;

  return (
    <button
      type='button'
      aria-label='Map. The pin stays in the middle, arrow keys move the map, plus and minus zoom'
      className='bg-muted focus-visible:ring-ring/50 absolute inset-0 size-full cursor-grab touch-none overflow-hidden outline-none focus-visible:ring-3 focus-visible:ring-inset active:cursor-grabbing'
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={stop}
      onPointerCancel={stop}
      onKeyDown={onKeyDown}
    >
      <svg aria-hidden='true' className='absolute inset-0 size-full'>
        <defs>
          <pattern
            id={pattern}
            width={TILE}
            height={TILE}
            patternUnits='userSpaceOnUse'
            patternTransform={`translate(${-(offset.x % TILE)} ${-(offset.y % TILE)})`}
          >
            <path
              d='M0 60H240M0 180H240M70 0V240M190 0V240M70 120H190'
              className='stroke-background'
              strokeWidth='10'
              fill='none'
            />
            <rect x='88' y='78' width='46' height='26' rx='3' className='fill-success/20' />
            <rect x='208' y='78' width='24' height='60' rx='3' className='fill-border' />
            <rect x='90' y='136' width='34' height='26' rx='3' className='fill-border' />
          </pattern>
        </defs>
        <rect width='100%' height='100%' fill={`url(#${pattern})`} />
      </svg>
      {diameter > 0 && (
        <span
          className='border-primary bg-primary/15 absolute top-1/2 left-1/2 -translate-1/2 rounded-full border'
          style={{ width: diameter, height: diameter }}
        />
      )}
      <span className='bg-background text-muted-foreground absolute bottom-2 left-2 rounded px-1.5 py-0.5 text-xs'>
        Test map
      </span>
    </button>
  );
}
