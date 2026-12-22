'use client';

import { Button } from '@kiranamart/ui-web';
import { useRouter } from 'next/navigation';
import { FormAlert } from '@/components/form-alert';
import { useCustomer } from '@/features/auth/components/customer-provider';
import type { ChosenLocation } from '@/lib/location/types';
import { useBrowseAnyway } from '../api/use-browse-anyway';
import { useLocation } from './location-provider';
import { NotServiceableArt } from './not-serviceable-art';
import { notServiceableText } from './not-serviceable-text';
import { NotifyForm } from './notify-form';

/** /not-serviceable (STR-W4.3): why, "Notify me", another place, or look around anyway. */
export function NotServiceablePanel({
  location,
  alreadyAsked
}: {
  location: ChosenLocation;
  alreadyAsked: boolean;
}) {
  const router = useRouter();
  const customer = useCustomer();
  const { openPicker } = useLocation();
  const browse = useBrowseAnyway();
  const { title, text } = notServiceableText(location);
  const { pincode } = location.place;

  return (
    <section className='mx-auto flex w-full max-w-[440px] flex-col gap-5 px-4 py-6 sm:py-9'>
      <NotServiceableArt comingSoon={location.delivery.reason === 'coming_soon'} />
      <div className='flex flex-col gap-2 text-center'>
        <h1 className='text-2xl font-bold tracking-tight text-balance sm:text-3xl'>{title}</h1>
        <p className='text-muted-foreground'>{text}</p>
      </div>
      {pincode ? (
        // Another place starts a new form.
        <NotifyForm
          key={pincode}
          initialPhone={customer?.phone ?? null}
          alreadyAsked={alreadyAsked}
        />
      ) : (
        <FormAlert tone='info'>
          We don&apos;t know the pincode of this point. Choose a nearby address to get a message
          when we start.
        </FormAlert>
      )}
      <div className='flex flex-col gap-1 border-t pt-4'>
        <Button type='button' variant='outline' className='h-11 w-full' onClick={openPicker}>
          Change location
        </Button>
        <Button
          type='button'
          variant='link'
          className='h-11 w-full'
          loading={browse.isPending}
          onClick={() =>
            browse.mutate(undefined, {
              onSuccess: () => {
                router.push('/');
                router.refresh();
              }
            })
          }
        >
          Look around the shop anyway
        </Button>
        {browse.isError && <FormAlert>Something went wrong. Try again.</FormAlert>}
      </div>
    </section>
  );
}
