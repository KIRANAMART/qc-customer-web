// Loads the Google Maps JavaScript API once per page, only when a map is really shown (same as in
// qc-admin-web, KAN-268).
// https://developers.google.com/maps/documentation/javascript/load-maps-js-api
import type { GoogleMapsLibrary, GoogleMapsNamespace } from './google-maps-types';

declare global {
  /** Google sign-in uses the same global (lib/google/identity-services.ts). */
  interface GoogleGlobal {
    maps?: GoogleMapsNamespace;
  }
  interface Window {
    google?: GoogleGlobal;
    /** Google calls this when it refuses the key (wrong key, website not allowed, no billing). */
    gm_authFailure?: () => void;
    qcGoogleMapsReady?: () => void;
  }
}

const TIMEOUT_MS = 15_000;

let loading: Promise<GoogleMapsLibrary> | null = null;
let refused = false;
const refusedListeners = new Set<() => void>();

/** Google checks the key after the map is drawn, so a refusal can come late. */
export function onGoogleMapsRefused(listener: () => void): () => void {
  refusedListeners.add(listener);
  return () => void refusedListeners.delete(listener);
}

export function loadGoogleMaps(browserKey: string): Promise<GoogleMapsLibrary> {
  // Asking again can't help: the answer for this key and website stays until a page reload.
  if (refused) return Promise.reject(new Error('Google Maps refused the browser key'));
  loading ??= load(browserKey).catch((error: unknown) => {
    loading = null; // "Try again" starts over
    throw error;
  });
  return loading;
}

async function load(browserKey: string): Promise<GoogleMapsLibrary> {
  window.gm_authFailure = () => {
    refused = true;
    for (const listener of refusedListeners) listener();
  };
  if (!window.google?.maps?.importLibrary) await addScript(browserKey);
  const maps = window.google?.maps;
  if (!maps) throw new Error('Google Maps did not load');
  return maps.importLibrary('maps');
}

function addScript(browserKey: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      reject(new Error('The Google Maps script did not load'));
    };
    const timer = setTimeout(fail, TIMEOUT_MS);
    window.qcGoogleMapsReady = () => {
      clearTimeout(timer);
      resolve();
    };
    const query = new URLSearchParams({
      key: browserKey,
      v: 'weekly',
      loading: 'async',
      callback: 'qcGoogleMapsReady',
      language: 'en',
      region: 'IN'
    });
    script.src = `https://maps.googleapis.com/maps/api/js?${query}`;
    script.async = true;
    script.addEventListener('error', fail);
    document.head.append(script);
  });
}
