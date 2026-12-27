import { FormAlert } from '@/components/form-alert';
import type { SearchDetails } from '@/lib/search/types';

const list = new Intl.ListFormat('en-IN', { type: 'conjunction' });

/** "aloo and potato": the typed words and what they stand for, each once. */
const meaningText = (meanings: SearchDetails['meanings']) => [
  ...new Set(meanings.flatMap(({ word, means }) => [word, means]))
];

/** Says what the search did with the words, so nobody wonders about the products. */
export function SearchNotes({
  words,
  details,
  soldOut
}: {
  words: string;
  details: SearchDetails;
  /** Everything that was found. */
  soldOut: boolean;
}) {
  const { outcome, searched_for, meanings, size } = details;
  return (
    <>
      {outcome === 'corrected' && (
        <p className='wrap-anywhere'>
          We found nothing for &quot;{words}&quot;, so we searched for{' '}
          <strong>{searched_for}</strong>.
        </p>
      )}
      {meanings.length > 0 && (
        <p>
          Showing products for{' '}
          {list
            .formatToParts(meaningText(meanings))
            .map(({ type, value }) =>
              type === 'element' ? <strong key={value}>{value}</strong> : value
            )}
          .
        </p>
      )}
      {size && !size.found && (
        <p>
          We don&apos;t have <strong>{size.label}</strong> near you. These are the sizes you can
          get.
        </p>
      )}
      {soldOut && (
        <FormAlert tone='warning'>
          <strong>Out of stock near you.</strong> Nobody has it right now.
        </FormAlert>
      )}
    </>
  );
}
