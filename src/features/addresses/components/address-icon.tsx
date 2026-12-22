import { Icons } from '@/components/icons';
import type { AddressLabel } from '@/lib/addresses/types';

const ICONS = { home: Icons.home, work: Icons.work, other: Icons.pin };

export function AddressIcon({ label }: { label: AddressLabel }) {
  const Icon = ICONS[label];
  return <Icon className='text-muted-foreground' />;
}
