// Line icons of the shop, 24 x 24, in the current text colour. Decorative: text says the same.
import { cn } from '@kiranamart/ui-web';

function icon(paths: React.ReactNode) {
  return function Icon({ className }: { className?: string }) {
    return (
      <svg
        aria-hidden='true'
        viewBox='0 0 24 24'
        fill='none'
        stroke='currentColor'
        strokeWidth='2'
        strokeLinecap='round'
        strokeLinejoin='round'
        className={cn('size-5 shrink-0', className)}
      >
        {paths}
      </svg>
    );
  };
}

export const Icons = {
  pin: icon(
    <>
      <path d='M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z' />
      <circle cx='12' cy='10' r='2.5' />
    </>
  ),
  locate: icon(
    <>
      <circle cx='12' cy='12' r='6' />
      <path d='M12 2v4M12 18v4M2 12h4M18 12h4' />
    </>
  ),
  home: icon(<path d='M4 11l8-7 8 7v9H4z' />),
  work: icon(<path d='M4 8h16v11H4zM9 8V5h6v3' />),
  search: icon(
    <>
      <circle cx='11' cy='11' r='6' />
      <path d='M20 20l-4.5-4.5' />
    </>
  ),
  close: icon(<path d='M6 6l12 12M18 6L6 18' />),
  back: icon(<path d='M15 5l-7 7 7 7' />),
  down: icon(<path d='M6 9l6 6 6-6' />),
  next: icon(<path d='M9 5l7 7-7 7' />),
  clock: icon(
    <>
      <circle cx='12' cy='12' r='8' />
      <path d='M12 8v4l3 2' />
    </>
  ),
  history: icon(
    <>
      <path d='M4 12a8 8 0 1 0 2.5-5.8L4 8.5' />
      <path d='M4 4v4.5h4.5M12 8v4l3 2' />
    </>
  ),
  trending: icon(<path d='M4 17l6-6 4 4 6-7M15 8h5v5' />),
  grid: icon(<path d='M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z' />),
  coupon: icon(<path d='M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 9.5v1M14 13.5v1' />),
  done: icon(<path d='M5 12l5 5 9-10' />),
  info: icon(
    <>
      <circle cx='12' cy='12' r='9' />
      <path d='M12 11v5M12 7.5v.5' />
    </>
  ),
  picture: icon(<path d='M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4' />)
};
