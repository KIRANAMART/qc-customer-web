import { HowWeSortButton } from '@/features/catalog/components/how-we-sort';

// Help, returns, terms, privacy and the company details (name, address, customer care, grievance
// officer) come with the pages they lead to.
export function SiteFooter() {
  return (
    <footer className='text-muted-foreground border-t max-sm:group-has-data-page-bar/shop:hidden'>
      <div className='mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm sm:flex-row-reverse sm:items-center sm:justify-between'>
        <HowWeSortButton className='focus-visible:ring-ring/50 flex min-h-11 items-center self-start rounded underline underline-offset-4 outline-none focus-visible:ring-3 sm:self-auto' />
        <p>© KiranaMart. Groceries and daily essentials, delivered fast.</p>
      </div>
    </footer>
  );
}
