import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubApi } from '@/test/api-server';
import { jsonResponse, renderWithQuery } from '@/test/render-with-query';
import { PlaceFinder } from './place-finder';

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, 'geolocation');
});

type Locate = Geolocation['getCurrentPosition'];

function stubGeolocation(getCurrentPosition: Locate) {
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: { getCurrentPosition }
  });
}
const failing =
  (code: number): Locate =>
  (_ok, fail) =>
    fail?.({ code, PERMISSION_DENIED: 1 } as GeolocationPositionError);

const detect = () => screen.getByRole('button', { name: /Use my current location/ });
const type = (value: string) =>
  fireEvent.change(screen.getByLabelText('Search area, street or building'), { target: { value } });

const indiranagar = { id: '1', title: 'Indiranagar', subtitle: 'Bengaluru, Karnataka' };
const opened = {
  point: { latitude: 12.9719, longitude: 77.6412 },
  place: { area: 'Indiranagar', city: 'Bengaluru', pincode: '560038' },
  kind: 'area'
};

describe('PlaceFinder: current location', () => {
  it('asks the browser only after the tap, then gives the position on', () => {
    const locate = vi.fn<Locate>((ok) =>
      ok({ coords: { latitude: 12.9, longitude: 77.6, accuracy: 40 } } as GeolocationPosition)
    );
    stubGeolocation(locate);
    const onFound = vi.fn();
    renderWithQuery(<PlaceFinder onFound={onFound} />);
    expect(locate).not.toHaveBeenCalled();
    fireEvent.click(detect());
    expect(locate.mock.calls[0]![2]).toMatchObject({ timeout: 10_000 });
    expect(onFound).toHaveBeenCalledWith({
      point: { latitude: 12.9, longitude: 77.6 },
      accuracyMetres: 40,
      place: null,
      kind: 'building'
    });
  });

  it('shows that it is asking, and ignores a late answer after a search was chosen', async () => {
    let answer: PositionCallback = () => {};
    stubGeolocation((ok) => {
      answer = ok;
    });
    stubApi({
      'POST places/search': jsonResponse(200, { places: [indiranagar], attribution: null }),
      'POST places/details': jsonResponse(200, opened)
    });
    const onFound = vi.fn();
    renderWithQuery(<PlaceFinder onFound={onFound} />);
    fireEvent.click(detect());
    expect(screen.getByRole('button', { name: /Finding you/ })).toBeDisabled();
    type('indira');
    fireEvent.click(await screen.findByRole('button', { name: /Indiranagar/ }));
    answer({ coords: { latitude: 1, longitude: 2, accuracy: 3 } } as GeolocationPosition);
    await waitFor(() => expect(onFound).toHaveBeenCalledTimes(1));
  });

  it('blocked: says how to go on and lets the person try again', () => {
    stubGeolocation(failing(1));
    renderWithQuery(<PlaceFinder onFound={vi.fn()} />);
    fireEvent.click(detect());
    expect(screen.getByText('Location is blocked for this site.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Use my current location/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Try my location again' })).toBeInTheDocument();
  });

  it('not found or not supported', () => {
    stubGeolocation(failing(3));
    const { unmount } = renderWithQuery(<PlaceFinder onFound={vi.fn()} />);
    fireEvent.click(detect());
    expect(screen.getByText("We couldn't find your position.")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try my location again' })).toBeInTheDocument();
    unmount();

    Reflect.deleteProperty(navigator, 'geolocation');
    renderWithQuery(<PlaceFinder onFound={vi.fn()} />);
    fireEvent.click(detect());
    expect(screen.getByText("We couldn't find your position.")).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try my location again' })).toBeNull();
  });
});

describe('PlaceFinder: search', () => {
  it('starts at three letters and hands the chosen place on', async () => {
    const calls = stubApi({
      'POST places/search': jsonResponse(200, {
        places: [indiranagar],
        attribution: 'Google Maps'
      }),
      'POST places/details': jsonResponse(200, opened)
    });
    const onFound = vi.fn();
    renderWithQuery(<PlaceFinder onFound={onFound}>saved addresses</PlaceFinder>);
    type('in');
    expect(screen.getByText('saved addresses')).toBeInTheDocument();
    type('indira');
    expect(screen.getByText('Searching…')).toBeInTheDocument();
    expect(screen.queryByText('saved addresses')).toBeNull();
    fireEvent.click(await screen.findByRole('button', { name: /Indiranagar/ }));
    expect(screen.getByText('Google Maps')).toHaveAttribute('translate', 'no');
    await waitFor(() => expect(onFound).toHaveBeenCalledWith({ ...opened, accuracyMetres: null }));
    // One session from the first letter to the chosen place, a new one after it.
    const [searched, chosen] = calls as { route: string; body: { session: string } }[];
    expect(searched).toMatchObject({ route: 'POST places/search', body: { query: 'indira' } });
    expect(chosen).toEqual({
      route: 'POST places/details',
      body: { id: '1', session: searched!.body.session }
    });
    type('indiranagar');
    await waitFor(() => expect(calls).toHaveLength(3));
    expect((calls[2]!.body as { session: string }).session).not.toBe(searched!.body.session);
  });

  it('a place that does not open says so; typing on forgets the tap', async () => {
    let answer: (response: Response) => void = () => {};
    stubApi({
      'POST places/search': jsonResponse(200, { places: [indiranagar], attribution: null }),
      'POST places/details': () => new Promise<Response>((resolve) => (answer = resolve))
    });
    const onFound = vi.fn();
    renderWithQuery(<PlaceFinder onFound={onFound} />);
    type('indira');
    fireEvent.click(await screen.findByRole('button', { name: /Indiranagar/ }));
    expect(await screen.findByRole('button', { name: /Opening/ })).toBeDisabled();
    answer(jsonResponse(503, { code: 'PLACES_UNAVAILABLE', message: 'x' }));
    expect(await screen.findByText(/Couldn't open this place/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Indiranagar/ }));
    await screen.findByRole('button', { name: /Opening/ });
    type('indi');
    answer(jsonResponse(200, opened));
    await waitFor(() => expect(screen.queryByText('Opening…')).toBeNull());
    expect(onFound).not.toHaveBeenCalled();
  });

  it('nothing found offers the current location again', async () => {
    stubApi({ 'POST places/search': jsonResponse(200, { places: [], attribution: null }) });
    renderWithQuery(<PlaceFinder onFound={vi.fn()} />);
    type('indrangr');
    expect(await screen.findByText('No places found')).toBeInTheDocument();
    expect(detect()).toBeInTheDocument();
  });

  it('a failed search can be tried again', async () => {
    let works = false;
    stubApi({
      'POST places/search': () =>
        works
          ? jsonResponse(200, { places: [indiranagar], attribution: null })
          : jsonResponse(503, { code: 'PLACES_UNAVAILABLE', message: 'x' })
    });
    renderWithQuery(<PlaceFinder onFound={vi.fn()} />);
    type('indira');
    await screen.findByText("Search isn't working right now");
    works = true;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Indiranagar/ })).toBeVisible());
  });
});
