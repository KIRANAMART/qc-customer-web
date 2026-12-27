import { vi } from 'vitest';
import type { ChosenLocation } from '@/lib/location/types';

export const INDIRANAGAR: ChosenLocation = {
  point: { latitude: 12.9719, longitude: 77.6412 },
  place: { area: 'Indiranagar', city: 'Bengaluru', pincode: '560038' },
  address: null,
  delivery: {
    serviceable: true,
    reason: null,
    store: { id: 's1', name: 'Indiranagar' },
    city: { name: 'Bengaluru', expectedLaunchMonth: null },
    etaMinutes: 15,
    nextOpeningAt: null,
    closureName: null
  },
  checkedAt: '2026-12-27T10:00:00.000Z'
};

/** What useLocation() gives in component tests; set `location` in the test. */
export const locationState = {
  location: null as ChosenLocation | null,
  openPicker: vi.fn(),
  openPickerToAdd: vi.fn(),
  changing: false,
  locationChanged: vi.fn()
};
