import Link from 'next/link';
import { categoryPath } from '@/lib/shop/paths';
import { ShopLink } from '../navigation/shop-link';

interface Step {
  name: string;
  slug: string;
}

/** Desktop only; phones have the back arrow. `current` is the open page itself, without a link. */
export function Breadcrumb({ steps, current }: { steps: Step[]; current?: string }) {
  return (
    <nav aria-label='Breadcrumb' className='text-muted-foreground hidden text-xs sm:block'>
      <ol className='flex flex-wrap gap-1.5'>
        <li>
          <Link href='/' prefetch={false} className='text-primary underline underline-offset-4'>
            Home
          </Link>
        </li>
        {steps.map(({ name, slug }) => (
          <li key={slug} className='flex gap-1.5'>
            <span aria-hidden='true'>/</span>
            <ShopLink
              href={categoryPath(slug)}
              to={{ kind: 'category', slug }}
              className='text-primary underline underline-offset-4'
            >
              {name}
            </ShopLink>
          </li>
        ))}
        {current && (
          <li className='flex gap-1.5' aria-current='page'>
            <span aria-hidden='true'>/</span>
            {current}
          </li>
        )}
      </ol>
    </nav>
  );
}
