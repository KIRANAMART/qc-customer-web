import { ASKED_COOKIE } from '../../src/lib/location/asked-cookie';

/** Browser state of someone who has seen the location picker, so it does not open by itself. */
export function returningVisitor(domain: string) {
  return {
    cookies: [
      {
        name: ASKED_COOKIE,
        value: '1',
        domain,
        path: '/',
        expires: -1,
        httpOnly: false,
        secure: true,
        sameSite: 'Lax' as const
      }
    ],
    origins: []
  };
}
