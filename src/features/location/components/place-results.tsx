import { Button, Skeleton } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import type { PlaceSearchResult } from '@/lib/places/types';
import { OptionRow } from './option-row';

/** Search results in all their states: loading, found, nothing, failed. */
export function PlaceResults({
  result,
  failed,
  onRetry,
  opening,
  onChoose
}: {
  result: PlaceSearchResult | undefined;
  failed: boolean;
  onRetry: () => void;
  /** Id of the tapped place while its position loads. */
  opening: string | null;
  onChoose: (id: string) => void;
}) {
  if (failed) {
    return (
      <div role='alert' className='flex flex-col items-start gap-1'>
        <p className='font-semibold'>Search isn&apos;t working right now</p>
        <Button type='button' variant='link' className='h-11 px-0' onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }
  if (!result) {
    return (
      <div role='status' className='divide-y'>
        <span className='sr-only'>Searching…</span>
        {[0, 1, 2].map((i) => (
          <div key={i} className='flex gap-3 py-3'>
            <Skeleton className='size-5' />
            <div className='flex flex-col gap-2'>
              <Skeleton className='h-3 w-36' />
              <Skeleton className='h-2 w-52' />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (result.places.length === 0) {
    return (
      <div role='status'>
        <p className='font-semibold'>No places found</p>
        <p className='text-muted-foreground text-sm'>
          Check the spelling, or try a nearby landmark or the pincode.
        </p>
      </div>
    );
  }
  return (
    <div>
      <ul aria-label='Places' className='divide-y'>
        {result.places.map((place) => (
          <li key={place.id}>
            <OptionRow
              icon={<Icons.pin className='text-muted-foreground' />}
              title={place.title}
              text={place.id === opening ? 'Opening…' : place.subtitle}
              disabled={opening !== null}
              onClick={() => onChoose(place.id)}
            />
          </li>
        ))}
      </ul>
      {result.attribution && (
        // Google: at least 12 px, never translated.
        <p translate='no' className='text-muted-foreground pt-2 text-xs'>
          {result.attribution}
        </p>
      )}
    </div>
  );
}
