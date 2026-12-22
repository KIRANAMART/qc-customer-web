'use client';

import { Button } from '@kiranamart/ui-web';
import { useCallback, useState } from 'react';
import { Icons } from '@/components/icons';
import { useMap } from '@/features/maps/map-provider';
import type { GeoPoint } from '@/lib/location/types';
import { useCurrentPosition, type DetectedPosition } from '../hooks/use-current-position';

/** Moving map under a fixed pin, or "The map didn't load" when there is none. */
export function PinMap({
  centre,
  kind,
  accuracyMetres,
  hint,
  onMove
}: {
  centre: GeoPoint;
  kind: 'area' | 'building';
  accuracyMetres: number | null;
  /** Shown until the map moves for the first time. */
  hint: string | null;
  onMove: (point: GeoPoint) => void;
}) {
  const { adapter, fail, retry } = useMap();
  const [accuracy, setAccuracy] = useState(accuracyMetres);
  const found = useCallback(
    (position: DetectedPosition) => {
      setAccuracy(position.accuracyMetres);
      onMove(position.point);
    },
    [onMove]
  );
  const position = useCurrentPosition(found);

  if (!adapter) {
    return (
      <div className='flex h-32 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed text-center'>
        <strong className='text-sm'>The map didn&apos;t load</strong>
        {retry ? (
          <Button type='button' variant='link' className='h-11' onClick={retry}>
            Try again
          </Button>
        ) : (
          <span className='text-muted-foreground text-xs'>You can go on without it.</span>
        )}
      </div>
    );
  }

  const { MovingMap } = adapter;
  return (
    // The sheet closes when it is swiped down; a drag on the map must move the map instead.
    <div
      data-base-ui-swipe-ignore=''
      className='relative h-60 shrink-0 overflow-hidden rounded-lg border'
    >
      <MovingMap
        centre={centre}
        zoom={kind === 'building' ? 17 : 15}
        accuracyMetres={accuracy}
        onFail={fail}
        onMove={(point) => {
          setAccuracy(null);
          onMove(point);
        }}
      />
      <svg
        aria-hidden='true'
        viewBox='0 0 30 38'
        className='pointer-events-none absolute top-1/2 left-1/2 h-11 w-8 -translate-x-1/2 -translate-y-full'
      >
        <path
          d='M15 1C7 1 1 7 1 15c0 10 14 22 14 22s14-12 14-22C29 7 23 1 15 1z'
          className='fill-foreground stroke-background'
          strokeWidth='2'
        />
        <circle cx='15' cy='15' r='5' className='fill-background' />
      </svg>
      {hint && (
        <span className='bg-foreground text-background pointer-events-none absolute top-2 left-2 rounded-lg px-2.5 py-1.5 text-xs'>
          {hint}
        </span>
      )}
      <Button
        type='button'
        variant='outline'
        size='icon-lg'
        aria-label='Go to my current location'
        loading={position.status === 'asking'}
        // Above the line with Google's name and terms, which must stay visible.
        className='absolute right-2 bottom-7 size-11 rounded-full'
        onClick={position.locate}
      >
        {position.status !== 'asking' && <Icons.locate className='text-primary' />}
      </Button>
      {['denied', 'unavailable', 'unsupported'].includes(position.status) && (
        <span
          role='status'
          className='bg-foreground text-background absolute top-2 left-2 rounded-lg px-2.5 py-1.5 text-xs'
        >
          We couldn&apos;t find your position. Move the map instead.
        </span>
      )}
    </div>
  );
}
