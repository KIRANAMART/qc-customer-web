import { BackLink } from '@/features/catalog/navigation/back-link';
import { PlaceButton } from '@/features/catalog/components/place-button';
import { SearchFieldButton } from '../field/search-field-button';

/**
 * Top bar of the results on the phone: the words, easy to change, and the place. The layout hides
 * the header and footer of the site while a page has this (data-page-bar), as with PageBar.
 */
export function SearchBar({ words }: { words: string }) {
  return (
    <div data-page-bar className='bg-background sticky top-0 z-10 border-b sm:hidden'>
      <div className='flex items-center py-2 pr-4 pl-1'>
        <BackLink parent='/' />
        <div className='min-w-0 flex-1'>
          <SearchFieldButton words={words} />
        </div>
      </div>
      <div className='border-t px-4'>
        <PlaceButton className='min-h-10 text-sm' />
      </div>
    </div>
  );
}
