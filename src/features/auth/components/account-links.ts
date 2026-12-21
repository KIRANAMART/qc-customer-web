// Account menu items (W5.4). Pages arrive with later epics: orders (ORD), addresses and
// profile (CUS), help (Support). Wallet appears with PAY. Until then they show "Soon".
export interface AccountLink {
  label: string;
  href: string;
  ready: boolean;
}

export const ACCOUNT_LINKS: readonly AccountLink[] = [
  { label: 'My orders', href: '/account/orders', ready: false },
  { label: 'Saved addresses', href: '/account/addresses', ready: false },
  { label: 'Profile', href: '/account/profile', ready: false },
  { label: 'Help and support', href: '/help', ready: false }
];
