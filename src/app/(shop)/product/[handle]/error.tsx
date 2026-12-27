'use client';

import { LoadFailed } from '@/features/catalog/components/load-failed';
import { PageBar } from '@/features/catalog/components/page-bar';

export default function ProductError({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <>
      <PageBar title='Product' parent='/' />
      <LoadFailed title="We couldn't load this product" error={error} retry={retry} />
    </>
  );
}
