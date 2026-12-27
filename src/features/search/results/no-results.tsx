import { CategoryGrid } from '@/features/catalog/components/category-grid';
import type { SearchDetails } from '@/lib/search/types';
import type { MenuCategory } from '@/lib/shop/types';
import { PopularWords } from '../panel/popular-words';
import { DidYouMean } from './did-you-mean';
import { MoreRail } from './more-rail';
import { ResultsHeading } from './results-heading';

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Nothing to show for these words (wireframe CAT-W6.2): why, and always a way on. */
export function NoResults({
  words,
  details,
  popular,
  categories
}: {
  words: string;
  details: SearchDetails;
  popular: string[];
  categories: MenuCategory[];
}) {
  const { outcome, did_you_mean, more } = details;
  return (
    <div className='mx-auto flex max-w-6xl flex-col gap-7 px-4 py-5'>
      <div className='flex flex-col gap-3'>
        {outcome === 'not_sold_here' ? (
          <>
            <ResultsHeading>{sentence(words)} is not sold near you</ResultsHeading>
            <p className='text-muted-foreground'>
              We sell it in other areas.{more && ' You can get these now:'}
            </p>
          </>
        ) : (
          <ResultsHeading>No results for &quot;{words}&quot;</ResultsHeading>
        )}
        {outcome === 'did_you_mean' && <DidYouMean words={did_you_mean} />}
        {outcome === 'nothing' && (
          <ul className='text-muted-foreground list-disc space-y-1 pl-5'>
            <li>Check the spelling.</li>
            <li>Use fewer words, for example &quot;jam&quot;.</li>
            <li>Hindi words in English letters work too, for example &quot;doodh&quot;.</li>
          </ul>
        )}
      </div>
      {more && <MoreRail more={more} />}
      <PopularWords words={popular} />
      <CategoryGrid categories={categories} />
    </div>
  );
}
