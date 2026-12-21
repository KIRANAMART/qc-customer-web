// Google ID token for "Continue with Google" (KAN-168 UI). Google Identity Services (the popup,
// GOOGLE_CLIENT_ID, CSP) is wired in IAM-I5; until then sign-in reports "not available".

export class GoogleSignInUnavailableError extends Error {
  constructor() {
    super('Google sign-in is not set up yet (IAM-I5).');
    this.name = 'GoogleSignInUnavailableError';
  }
}

/** Opens the Google popup and resolves with an ID token (JWT). */
export async function getGoogleIdToken(): Promise<string> {
  throw new GoogleSignInUnavailableError();
}
