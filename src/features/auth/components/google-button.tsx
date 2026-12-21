'use client';

import { Button } from '@kiranamart/ui-web';
import { useEffect, useRef, useState } from 'react';
import { renderGoogleButton } from '@/lib/google/identity-services';
import { useGoogleConfig } from '../api/use-google-config';

/** "G" mark for our own fallback button (Google's button brings its full-colour logo). */
function GoogleMark() {
  return (
    <span aria-hidden='true' className='text-base leading-none font-bold'>
      G
    </span>
  );
}

function FallbackButton({
  onClick,
  loading,
  disabled
}: {
  onClick?: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  return (
    <Button
      type='button'
      variant='outline'
      size='lg'
      className='w-full'
      onClick={onClick}
      loading={loading}
      disabled={disabled}
    >
      <GoogleMark />
      Continue with Google
    </Button>
  );
}

/**
 * "Continue with Google" (KAN-174). With a Google client id configured, this is Google's own button
 * (Google Identity Services): the customer picks an account in Google's popup and `onIdToken` gets the
 * ID token for our backend. Without one (Google sign-in off, or Google's script blocked), our own button
 * is shown and a click reports the error state.
 */
export function GoogleButton({
  onIdToken,
  onError,
  loading,
  disabled
}: {
  onIdToken: (idToken: string) => void;
  onError: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  const config = useGoogleConfig();
  const clientId = config.data?.clientId ?? null;
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  // GIS keeps the first callback it is given; always call the latest props.
  const callbacks = useRef({ onIdToken, onError });
  useEffect(() => {
    callbacks.current = { onIdToken, onError };
  });

  useEffect(() => {
    const el = container.current;
    if (!clientId || !el) return;
    let active = true;
    renderGoogleButton(
      el,
      clientId,
      (token) => callbacks.current.onIdToken(token),
      () => callbacks.current.onError()
    ).catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
    };
  }, [clientId]);

  if (config.isPending) return <FallbackButton disabled />;
  if (!clientId || failed) {
    return <FallbackButton onClick={onError} loading={loading} disabled={disabled} />;
  }

  const busy = loading || disabled;
  return (
    <div
      className='relative flex min-h-11 w-full justify-center'
      aria-busy={loading || undefined}
      data-testid='google-button'
    >
      <div
        ref={container}
        className={busy ? 'pointer-events-none w-full opacity-60' : 'w-full'}
        // Google's iframe sits here; keep it centred like our other full-width buttons.
        style={{ display: 'flex', justifyContent: 'center' }}
      />
      {loading && (
        <span role='status' className='sr-only'>
          Signing in with Google…
        </span>
      )}
    </div>
  );
}
