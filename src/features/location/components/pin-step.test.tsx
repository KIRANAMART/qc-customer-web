import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MapProvider } from '@/features/maps/map-provider';
import type { MapAdapter, MovingMapProps } from '@/features/maps/types';
import type { Delivery } from '@/lib/location/types';
import { stubApi } from '@/test/api-server';
import { jsonResponse, renderWithQuery } from '@/test/render-with-query';
import type { PinStart } from '../hooks/use-pinned-place';
import { PinStep } from './pin-step';

afterEach(() => vi.unstubAllGlobals());

const start: PinStart = {
  point: { latitude: 12.9719, longitude: 77.6412 },
  place: { area: 'Indiranagar', city: 'Bengaluru', pincode: '560038' },
  kind: 'area',
  accuracyMetres: null
};
const open: Delivery = {
  serviceable: true,
  reason: null,
  store: { id: 's1', name: 'Indiranagar' },
  city: null,
  etaMinutes: 15,
  nextOpeningAt: null,
  closureName: null
};
const MOVED = { latitude: 13.2473, longitude: 77.7085 };

let map: MovingMapProps;
const adapter: MapAdapter = {
  MovingMap: (props) => {
    map = props;
    return <div>map</div>;
  }
};

function renderStep(mapAdapter: MapAdapter | null = adapter, from = start) {
  renderWithQuery(
    <MapProvider adapter={mapAdapter}>
      <PinStep
        start={from}
        unservedText='Move the pin.'
        renderActions={(pinned) => (
          <button type='button' disabled={!pinned}>
            {pinned?.place?.area ?? 'no place'}
          </button>
        )}
      />
    </MapProvider>
  );
}

describe('PinStep', () => {
  it('knows the searched place, checks delivery, then follows the pin', async () => {
    const calls = stubApi({
      'POST location/check': (body) =>
        jsonResponse(200, {
          delivery:
            (body as { latitude: number }).latitude === MOVED.latitude
              ? { ...open, serviceable: false, reason: 'outside', store: null }
              : open
        }),
      'POST places/reverse': jsonResponse(200, {
        place: { area: 'Devanahalli', city: null, pincode: '562110' }
      })
    });
    renderStep();
    expect(screen.getByText('Checking if we deliver here…')).toBeInTheDocument();
    expect(await screen.findByText('We deliver here in 15 minutes.')).toBeInTheDocument();
    expect(screen.getByText('Bengaluru 560038')).toBeInTheDocument();
    expect(calls.map((c) => c.route)).toEqual(['POST location/check']);

    act(() => map.onMove(MOVED));
    expect(screen.getByRole('button', { name: 'no place' })).toBeDisabled();
    expect(await screen.findByText("We don't deliver here yet.")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Devanahalli' })).toBeEnabled();
    expect(calls).toHaveLength(3);
  });

  it('a failed check never guesses, and can be tried again', async () => {
    let works = false;
    stubApi({
      'POST location/check': () =>
        works
          ? jsonResponse(200, { delivery: open })
          : jsonResponse(502, { code: 'SERVER_ERROR', message: 'x' })
    });
    renderStep();
    expect(await screen.findByText("We couldn't check delivery here.")).toBeInTheDocument();
    works = true;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('We deliver here in 15 minutes.')).toBeInTheDocument();
  });

  it('works without a map, also when it breaks later', async () => {
    stubApi({ 'POST location/check': jsonResponse(200, { delivery: open }) });
    renderStep();
    await screen.findByText('We deliver here in 15 minutes.');
    act(() => map.onFail());
    expect(screen.getByText("The map didn't load")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Indiranagar' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('map')).toBeInTheDocument();
  });

  it('a point without an address still has a delivery answer', async () => {
    stubApi({
      'POST location/check': jsonResponse(200, { delivery: open }),
      'POST places/reverse': jsonResponse(503, { code: 'PLACES_UNAVAILABLE', message: 'x' })
    });
    renderStep(null, { ...start, place: null });
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(
      await screen.findByText('No address found for this point', {}, { timeout: 4000 })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'no place' })).toBeEnabled();
  });
});
