import Link from 'next/link';

/** "By continuing you agree to our Terms and Privacy policy." Pages come with the CMS ticket. */
export function TermsNote() {
  return (
    <p className='text-muted-foreground text-center text-xs'>
      By continuing you agree to our{' '}
      <Link href='/terms' className='text-primary underline-offset-4 hover:underline'>
        Terms
      </Link>{' '}
      and{' '}
      <Link href='/privacy' className='text-primary underline-offset-4 hover:underline'>
        Privacy policy
      </Link>
      .
    </p>
  );
}
