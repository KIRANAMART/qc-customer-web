'use client';

import { Button } from '@kiranamart/ui-web';
import { useCallback, useState, type ReactNode } from 'react';
import { FormAlert } from '@/components/form-alert';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { usePlaceDetails } from '../api/use-place-details';
import { usePlaceSearch } from '../api/use-place-search';
import { useCurrentPosition, type DetectedPosition } from '../hooks/use-current-position';
import type { PinStart } from '../hooks/use-pinned-place';
import { MIN_SEARCH_LETTERS } from '../schemas/place-search';
import { DetectButton } from './detect-button';
import { PlaceResults } from './place-results';
import { PlaceSearchField } from './place-search-field';

const SEARCH_AFTER_MS = 300;
const newSession = () => crypto.randomUUID();

/**
 * Current location or search. Both end on the map, so a person always checks the pin.
 * `children` (saved addresses, login hint) step aside while there are search results.
 */
export function PlaceFinder({
  onFound,
  offerDetect = true,
  children
}: {
  onFound: (start: PinStart) => void;
  offerDetect?: boolean;
  children?: ReactNode;
}) {
  const [text, setText] = useState('');
  const query = useDebouncedValue(text.trim(), SEARCH_AFTER_MS);
  const searching = text.trim().length >= MIN_SEARCH_LETTERS;
  // Google bills all searches up to the chosen place as one session, so a session ends there.
  const [session, setSession] = useState(newSession);
  const search = usePlaceSearch(searching ? query : '', session);
  const details = usePlaceDetails();

  const detected = useCallback(
    ({ point, accuracyMetres }: DetectedPosition) =>
      onFound({ point, accuracyMetres, place: null, kind: 'building' }),
    [onFound]
  );
  const position = useCurrentPosition(detected);
  const failed = ['denied', 'unavailable', 'unsupported'].includes(position.status);

  const choose = (id: string) => {
    position.cancel();
    details.mutate(
      { id, session },
      {
        onSuccess: (found) => {
          setSession(newSession());
          onFound({ ...found, accuracyMetres: null });
        }
      }
    );
  };
  const changeText = (value: string) => {
    // Typing on: the answer for an earlier tap must not open the map any more.
    details.reset();
    setText(value);
  };

  const noResults = searching && search.data?.places.length === 0;
  const detect = offerDetect && (
    <DetectButton asking={position.status === 'asking'} onClick={position.locate} />
  );

  return (
    <div className='flex flex-col gap-4'>
      {!searching && !failed && detect}
      {!searching && position.status === 'denied' && (
        <FormAlert tone='warning'>
          <strong>Location is blocked for this site.</strong> Search for your address below, or
          allow location in your browser settings and try again.
        </FormAlert>
      )}
      {!searching && (position.status === 'unavailable' || position.status === 'unsupported') && (
        <FormAlert tone='warning'>
          <strong>We couldn&apos;t find your position.</strong> Check that location is on for this
          device, or search for your address.
        </FormAlert>
      )}
      <PlaceSearchField value={text} onChange={changeText} />
      {searching ? (
        <>
          {details.isError && (
            <FormAlert>Couldn&apos;t open this place. Check your internet and try again.</FormAlert>
          )}
          <PlaceResults
            result={search.data}
            failed={search.isError && !search.isFetching}
            onRetry={() => void search.refetch()}
            opening={details.isPending ? details.variables.id : null}
            onChoose={choose}
          />
          {noResults && !failed && detect}
        </>
      ) : (
        <>
          {(position.status === 'denied' || position.status === 'unavailable') && (
            <Button
              type='button'
              variant='link'
              className='h-11 self-start px-0'
              onClick={position.locate}
            >
              Try my location again
            </Button>
          )}
          {position.status === 'asking' && (
            <p className='text-muted-foreground text-sm'>
              This takes a few seconds. You can also search.
            </p>
          )}
          {children}
        </>
      )}
    </div>
  );
}
