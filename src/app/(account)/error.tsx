'use client';

import { LoadFailed } from '@/features/catalog/components/load-failed';

/** The backend could not say who this is (KAN-384). That is no reason to send anyone to the login page. */
export default function AccountError({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <LoadFailed
      title="This page didn't load. You are still logged in."
      error={error}
      retry={retry}
    />
  );
}
