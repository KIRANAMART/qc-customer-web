import { BackLink } from '@/features/catalog/navigation/back-link';

/** Top bar of the cart on the phone, instead of the header of the site (data-page-bar). */
export function CartBar({ count }: { count: string }) {
  return (
    <div
      data-page-bar
      className='bg-background sticky top-0 z-10 flex items-center border-b py-1.5 pr-4 pl-1 sm:hidden'
    >
      <BackLink parent='/' />
      <p className='flex-1 text-lg font-bold'>Cart</p>
      <span className='text-muted-foreground text-sm'>{count}</span>
    </div>
  );
}
