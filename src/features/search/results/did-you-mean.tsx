import { ShopLink } from '@/features/catalog/navigation/shop-link';
import { searchPath } from '@/lib/search/words';

/** Near words with results here, when we are not sure enough to search for them by ourselves. */
export function DidYouMean({ words }: { words: string[] }) {
  return (
    <div className='flex flex-wrap items-center gap-2'>
      <p id='did-you-mean' className='text-muted-foreground'>
        Did you mean
      </p>
      <ul aria-labelledby='did-you-mean' className='flex flex-wrap gap-2'>
        {words.map((word) => (
          <li key={word}>
            <ShopLink
              href={searchPath(word)}
              to={{ kind: 'search', words: word }}
              className='focus-visible:ring-ring/50 flex h-10 items-center rounded-full border px-3.5 text-sm font-semibold outline-none focus-visible:ring-3'
            >
              {word}
            </ShopLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
