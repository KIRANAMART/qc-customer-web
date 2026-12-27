'use client';

import { SortRulesSheet } from './sort-rules-sheet';

/** The same for a search. The rule itself is SearchSort in qc-backend: change both together. */
export function HowWeSortResultsSheet(sheet: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <SortRulesSheet
      {...sheet}
      title='How we sort results'
      order='Best match'
      rules={[
        'In stock before out of stock',
        'How well the name, brand or category fits your words',
        'What you can order now before what opens later',
        'Faster delivery to you',
        'Newest'
      ]}
    />
  );
}
