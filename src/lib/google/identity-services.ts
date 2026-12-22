// Google Identity Services (GIS) for "Continue with Google" (KAN-174, IAM-I5).
// Loads Google's script once, then renders Google's own button. When the customer picks an account,
// GIS calls back with an ID token (JWT); we send it to our backend, which checks it (signature,
// audience = our client id, expiry) before signing the customer in. No Google secret is needed here.

export const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client';

interface CredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize(config: {
    client_id: string;
    callback: (response: CredentialResponse) => void;
    ux_mode?: 'popup' | 'redirect';
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
    use_fedcm_for_button?: boolean;
  }): void;
  renderButton(
    parent: HTMLElement,
    options: {
      type?: 'standard' | 'icon';
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
      shape?: 'rectangular' | 'pill';
      logo_alignment?: 'left' | 'center';
      width?: number;
    }
  ): void;
}

declare global {
  /** Google Maps adds its own part (features/maps/google-loader.ts). */
  interface GoogleGlobal {
    accounts?: { id?: GoogleAccountsId };
  }
  interface Window {
    google?: GoogleGlobal;
  }
}

let loading: Promise<GoogleAccountsId> | undefined;

/** Loads the GIS script (once per page) and resolves with google.accounts.id. */
export function loadGoogleIdentity(): Promise<GoogleAccountsId> {
  const ready = window.google?.accounts?.id;
  if (ready) return Promise.resolve(ready);
  loading ??= new Promise<GoogleAccountsId>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GIS_SCRIPT_URL;
    script.async = true;
    script.addEventListener('load', () => {
      const id = window.google?.accounts?.id;
      if (id) resolve(id);
      else reject(new Error('Google Identity Services did not start.'));
    });
    script.addEventListener('error', () =>
      reject(new Error('Google Identity Services could not be loaded.'))
    );
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    loading = undefined; // let a later render try again (e.g. flaky network)
    throw error;
  });
  return loading;
}

/** GIS buttons are 200..400 px wide; match the form width inside that range. */
export function googleButtonWidth(containerWidth: number): number {
  return Math.round(Math.min(400, Math.max(200, containerWidth || 400)));
}

/** Renders Google's button into `parent`; `onIdToken` gets the ID token after the account is picked. */
export async function renderGoogleButton(
  parent: HTMLElement,
  clientId: string,
  onIdToken: (idToken: string) => void,
  onError: () => void
): Promise<void> {
  const id = await loadGoogleIdentity();
  id.initialize({
    client_id: clientId,
    callback: (response) => (response.credential ? onIdToken(response.credential) : onError()),
    ux_mode: 'popup',
    auto_select: false,
    cancel_on_tap_outside: true,
    use_fedcm_for_button: true
  });
  parent.replaceChildren();
  id.renderButton(parent, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    text: 'continue_with',
    shape: 'rectangular',
    logo_alignment: 'center',
    width: googleButtonWidth(parent.clientWidth)
  });
}
