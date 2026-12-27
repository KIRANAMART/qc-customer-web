'use client';

import { LoadFailed } from '@/features/catalog/components/load-failed';
import { PageBar } from '@/features/catalog/components/page-bar';

export default function CategoryError({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <>
      <PageBar title='Category' parent='/' />
      <LoadFailed title="We couldn't load these products" error={error} retry={retry} />
    </>
  );
}
