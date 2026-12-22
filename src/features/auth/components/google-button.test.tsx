import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GoogleButton } from './google-button';
import { jsonResponse, renderWithQuery } from '@/test/render-with-query';

const CLIENT_ID = '1234567890-abc.apps.googleusercontent.com';

/** Stands in for Google Identity Services: renderButton draws a plain button that "picks" an account. */
function fakeGoogle(credential: string | undefined) {
  const initialize = vi.fn();
  const renderButton = vi.fn((parent: HTMLElement, _options: { text?: string }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Google account picker';
    button.addEventListener('click', () => initialize.mock.calls[0]![0].callback({ credential }));
    parent.appendChild(button);
  });
  window.google = { accounts: { id: { initialize, renderButton } } };
  return { initialize, renderButton };
}

afterEach(() => {
  vi.unstubAllGlobals();
  delete window.google;
});

describe('GoogleButton', () => {
  it('renders Google’s button with our client id and hands the ID token on', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(200, { clientId: CLIENT_ID })));
    const google = fakeGoogle('header.payload.signature');
    const onIdToken = vi.fn();
    renderWithQuery(<GoogleButton onIdToken={onIdToken} onError={vi.fn()} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Google account picker' }));
    expect(onIdToken).toHaveBeenCalledWith('header.payload.signature');
    expect(google.initialize.mock.calls[0]![0]).toMatchObject({
      client_id: CLIENT_ID,
      ux_mode: 'popup'
    });
    expect(google.renderButton.mock.calls[0]![1]).toMatchObject({ text: 'continue_with' });
  });

  it('reports an error when Google returns no credential', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(200, { clientId: CLIENT_ID })));
    fakeGoogle(undefined);
    const onError = vi.fn();
    renderWithQuery(<GoogleButton onIdToken={vi.fn()} onError={onError} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Google account picker' }));
    expect(onError).toHaveBeenCalled();
  });

  it('Google sign-in off: our own button, a click shows the error state', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(200, { clientId: null })));
    const onError = vi.fn();
    renderWithQuery(<GoogleButton onIdToken={vi.fn()} onError={onError} />);
    const button = screen.getByRole('button', { name: 'Continue with Google' });
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
    expect(onError).toHaveBeenCalled();
  });
});
