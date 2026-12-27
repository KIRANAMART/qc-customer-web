'use client';

import { LoadFailed } from '@/features/catalog/components/load-failed';

export default function ShopError({ error, retry }: { error: Error; retry: () => void }) {
  return <LoadFailed title="We couldn't load the shop" error={error} retry={retry} />;
}
