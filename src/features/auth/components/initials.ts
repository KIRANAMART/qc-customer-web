import type { CustomerUser } from '../api/types';

/** "Neha Gupta" -> "NG"; no name -> last 2 digits of the mobile, else "Me". */
export function initialsOf(user: Pick<CustomerUser, 'name' | 'phone' | 'email'>): string {
  const words = (user.name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length)
    return words
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join('');
  if (user.email) return user.email[0]!.toUpperCase();
  return 'Me';
}

/** Name for the menu header: name, else mobile, else email. */
export function displayName(user: Pick<CustomerUser, 'name' | 'phone' | 'email'>): string {
  return user.name ?? user.email ?? 'Your account';
}
