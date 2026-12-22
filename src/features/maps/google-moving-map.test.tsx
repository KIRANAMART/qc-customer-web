import { act, render, screen, waitFor } from '@testing-library/react';
import { StrictMode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GoogleMapOptions, LatLngLiteral } from './google-maps-types';
import type { MovingMapProps } from './types';

/** Stand-in for Google's library: records what our map asks for. */
class FakeMap {
  static last: FakeMap;
  static count = 0;
  centre: LatLngLiteral;
  zoom: number;
  listeners: Record<string, () => void> = {};
  setCenter = vi.fn((point: LatLngLiteral) => this.drag(point));
  constructor(_element: HTMLElement, options: GoogleMapOptions) {
    this.centre = options.center;
    this.zoom = options.zoom;
    FakeMap.last = this;
    FakeMap.count++;
  }
  getCenter = () => ({ toJSON: () => this.centre });
  getZoom = () => this.zoom;
  addListener(event: string, listener: () => void) {
    this.listeners[event] = listener;
  }
  drag(point: LatLngLiteral) {
    this.centre = point;
    this.listeners.center_changed?.();
  }
}

const script = () => document.querySelector<HTMLScriptElement>('script[src*="maps.googleapis"]');
const door = { latitude: 12.9719, longitude: 77.6412 };
const props = (over: Partial<MovingMapProps> = {}): MovingMapProps => ({
  centre: door,
  zoom: 17,
  accuracyMetres: null,
  onMove: vi.fn(),
  onFail: vi.fn(),
  ...over
});

describe('GoogleMovingMap', () => {
  let GoogleMovingMap: typeof import('./google-moving-map').GoogleMovingMap;
  const load = () =>
    act(async () => {
      Object.assign(window, {
        google: { maps: { importLibrary: async () => ({ Map: FakeMap }) } }
      });
      window.qcGoogleMapsReady?.();
    });

  beforeEach(async () => {
    FakeMap.count = 0;
    vi.resetModules(); // the loader keeps its state for the whole page
    ({ GoogleMovingMap } = await import('./google-moving-map'));
  });
  afterEach(() => {
    script()?.remove();
    delete window.google;
    vi.useRealTimers();
  });

  it('loads the script once with the browser key and opens at the point without moving it', async () => {
    const p = props();
    render(
      <StrictMode>
        <GoogleMovingMap {...p} browserKey='browser-key' />
      </StrictMode>
    );
    expect(document.querySelectorAll('script[src*="maps.googleapis"]')).toHaveLength(1);
    expect(new URL(script()!.src).searchParams.get('key')).toBe('browser-key');
    expect(screen.getByText('Loading map…')).toBeInTheDocument();
    await load();
    expect(screen.queryByText('Loading map…')).toBeNull();
    expect(FakeMap.count).toBe(1);
    expect(FakeMap.last.centre).toEqual({ lat: 12.9719, lng: 77.6412 });
    // Google also reports a centre when the box gets another size.
    act(() => FakeMap.last.drag({ lat: 12.97190000001, lng: 77.6412 }));
    expect(p.onMove).not.toHaveBeenCalled();
  });

  it('reports every move, and is not pulled back by its own older points', async () => {
    const onMove = vi.fn();
    let setPoint: (point: typeof door) => void = () => {};
    function Parent() {
      const [centre, set] = useState(door);
      setPoint = set;
      return (
        <GoogleMovingMap
          {...props({ centre, onMove: (p) => (onMove(p), set(p)) })}
          browserKey='k'
        />
      );
    }
    render(<Parent />);
    await load();
    act(() => FakeMap.last.drag({ lat: 12.98123456, lng: 77.65 }));
    const first = onMove.mock.calls[0]![0];
    expect(first).toEqual({ latitude: 12.981235, longitude: 77.65 });
    act(() => FakeMap.last.drag({ lat: 12.99, lng: 77.65 }));
    act(() => setPoint(first)); // React shows an older point while the finger still moves
    expect(FakeMap.last.setCenter).not.toHaveBeenCalled();

    onMove.mockClear();
    act(() => setPoint({ latitude: 13, longitude: 77.7 })); // "Go to my current location"
    expect(FakeMap.last.setCenter).toHaveBeenCalledExactlyOnceWith({ lat: 13, lng: 77.7 });
    expect(onMove).not.toHaveBeenCalled();
  });

  it('draws how exact a detected position is, at every zoom', async () => {
    const { container } = render(
      <GoogleMovingMap {...props({ accuracyMetres: 40 })} browserKey='k' />
    );
    await load();
    const width = () =>
      parseFloat(container.querySelector<HTMLElement>('span[style]')!.style.width);
    const before = width();
    FakeMap.last.zoom = 16;
    act(() => FakeMap.last.listeners.zoom_changed!());
    expect(width()).toBeCloseTo(before / 2);
  });

  it('a script that does not load fails, and the next try asks again', async () => {
    const p = props();
    const { unmount } = render(<GoogleMovingMap {...p} browserKey='k' />);
    const first = script()!;
    await act(async () => void first.dispatchEvent(new Event('error')));
    expect(p.onFail).toHaveBeenCalledOnce();
    unmount();
    render(<GoogleMovingMap {...props()} browserKey='k' />);
    expect(script()).not.toBe(first);
    await load();
    expect(screen.queryByText('Loading map…')).toBeNull();
  });

  it('gives up after 15 seconds without an answer', async () => {
    vi.useFakeTimers();
    const p = props();
    render(<GoogleMovingMap {...p} browserKey='k' />);
    await act(() => vi.advanceTimersByTimeAsync(15_000));
    expect(p.onFail).toHaveBeenCalledOnce();
  });

  it('a key refused after the map is drawn also fails, and is not asked again', async () => {
    const p = props();
    const { unmount } = render(<GoogleMovingMap {...p} browserKey='k' />);
    await load();
    act(() => window.gm_authFailure?.());
    expect(p.onFail).toHaveBeenCalledOnce();
    unmount();
    const again = props();
    render(<GoogleMovingMap {...again} browserKey='k' />);
    await waitFor(() => expect(again.onFail).toHaveBeenCalledOnce());
  });
});
