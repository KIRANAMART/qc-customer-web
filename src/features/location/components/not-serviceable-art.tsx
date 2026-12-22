/** Map with a crossed pin, or buildings with a clock for a city that starts soon. */
export function NotServiceableArt({ comingSoon }: { comingSoon: boolean }) {
  return (
    <svg
      aria-hidden='true'
      viewBox='0 0 190 110'
      fill='none'
      strokeWidth='3'
      strokeLinecap='round'
      strokeLinejoin='round'
      className='h-28 w-48 self-center'
    >
      {comingSoon ? (
        <>
          <path
            d='M30 96V52h34v44M64 96V34h40v62M104 96V58h40v38M14 96h162'
            className='fill-muted stroke-muted-foreground'
          />
          <circle cx='146' cy='36' r='20' className='fill-background stroke-primary' />
          <path d='M146 24v12l8 6' className='stroke-primary' />
        </>
      ) : (
        <>
          <path
            d='M20 96L70 80L120 96L170 80V30L120 46L70 30L20 46z'
            className='fill-muted stroke-muted-foreground'
          />
          <path d='M70 30V80M120 46V96' className='stroke-muted-foreground' />
          <path
            d='M95 78s20-20 20-36a20 20 0 0 0-40 0c0 16 20 36 20 36z'
            className='fill-background stroke-destructive'
          />
          <path d='M88 35l14 14M102 35L88 49' className='stroke-destructive' />
        </>
      )}
    </svg>
  );
}
