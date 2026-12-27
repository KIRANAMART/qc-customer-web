'use client';

import { cn } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { ShopImage } from '@/features/catalog/components/shop-image';
import { rupees } from '@/lib/shop/money';
import { SearchLink } from '../field/search-go';
import type { SearchOption } from './options';

/** One line of the suggestions. */
export function SuggestionLine({
  id,
  option,
  typed,
  active,
  onChoose
}: {
  id: string;
  option: SearchOption;
  /** Shown thin, the rest of a word bold. Empty: all bold. */
  typed: string;
  /** Marked with the arrow keys. */
  active: boolean;
  onChoose: () => void;
}) {
  return (
    <SearchLink
      id={id}
      role='option'
      aria-selected={active}
      tabIndex={-1}
      href={option.href}
      to={option.to}
      onNavigate={onChoose}
      className={cn(
        '-mx-2 flex min-h-11 items-center gap-3 px-2 py-1 leading-tight outline-none',
        active
          ? 'bg-primary/10 ring-primary rounded-lg ring-2 ring-inset'
          : 'hover:bg-muted active:bg-muted hover:rounded-lg active:rounded-lg'
      )}
    >
      <Content option={option} typed={typed} />
    </SearchLink>
  );
}

function Content({ option, typed }: { option: SearchOption; typed: string }) {
  switch (option.kind) {
    case 'recent':
      return (
        <>
          <Icons.history className='text-muted-foreground' />
          <span className='min-w-0 wrap-break-word'>
            <NewPart text={option.words} typed={typed} />
            <span className='sr-only'>, searched before</span>
          </span>
        </>
      );
    case 'word':
      return (
        <>
          <Icons.search className='text-muted-foreground' />
          <span className='min-w-0 wrap-break-word'>
            <NewPart text={option.words} typed={typed} />
            {option.meaningOf && ` (${option.meaningOf})`}
          </span>
        </>
      );
    case 'category':
      return (
        <>
          <Icons.grid className='text-primary' />
          <TwoLines
            first={option.category.name}
            second={option.category.parent && `in ${option.category.parent}`}
          />
          <span className='text-muted-foreground text-sm'>Category</span>
        </>
      );
    case 'product': {
      const { name, image, size_label, in_stock, price_paise } = option.product;
      return (
        <>
          <ShopImage
            image={image}
            sizes='44px'
            decorative
            small
            className={cn('my-1 w-11 shrink-0', !in_stock && 'opacity-50')}
          />
          <TwoLines first={name} second={size_label} />
          {in_stock ? (
            price_paise !== null && <strong>{rupees(price_paise)}</strong>
          ) : (
            <span className='text-muted-foreground text-sm'>Out of stock</span>
          )}
        </>
      );
    }
    case 'all':
      return (
        <span className='text-primary flex min-w-0 flex-1 items-center justify-between font-semibold'>
          <span className='min-w-0 wrap-break-word'>
            See all results for &quot;{option.words}&quot;
          </span>
          <Icons.next className='size-4' />
        </span>
      );
  }
}

function TwoLines({ first, second }: { first: string; second: string | null }) {
  return (
    <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
      <span className='wrap-break-word'>{first}</span>
      {second && <span className='text-muted-foreground text-sm'>{second}</span>}
    </span>
  );
}

/** "mil" + bold "k": what the customer has not typed yet stands out. */
function NewPart({ text, typed }: { text: string; typed: string }) {
  const same = typed.trim().toLowerCase();
  // At the start of a word: "mil" is in "toned milk" too.
  const at = same ? ` ${text.toLowerCase()}`.indexOf(` ${same}`) : -1;
  if (at < 0) return <strong>{text}</strong>;
  return (
    <>
      <strong>{text.slice(0, at)}</strong>
      {text.slice(at, at + same.length)}
      <strong>{text.slice(at + same.length)}</strong>
    </>
  );
}
