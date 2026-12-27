'use client';

import { useId, useState, type KeyboardEvent } from 'react';
import type { Destination } from '@/features/catalog/navigation/shop-navigation';
import { useDelayedFlag } from '@/hooks/use-delayed-flag';
import { rememberSearch } from '@/lib/search/recent-searches';
import type { ShopPlace } from '@/lib/shop/types';
import { cleanWords, enoughLetters, MAX_LETTERS, searchPath } from '@/lib/search/words';
import { useSuggestions } from '../api/use-suggestions';
import { optionsFor, type SearchOption } from '../panel/options';
import { useOnline } from './use-online';
import { useRecentSearches } from './use-recent-searches';

/** What stands under the field. */
export type PanelState =
  /** Nothing typed yet: recent and popular searches. */
  | { kind: 'start' }
  | { kind: 'loading' }
  | { kind: 'list'; options: SearchOption[]; didYouMean: boolean; place: ShopPlace }
  | { kind: 'none' }
  | { kind: 'failed' }
  | { kind: 'offline' };

export interface SearchField {
  id: string;
  /** What the customer typed. */
  typed: string;
  /** What the field shows: the words chosen with the arrow keys, else what was typed. */
  shown: string;
  panel: PanelState;
  active: SearchOption | null;
  type: (text: string) => void;
  /** Takes back a choice made with the arrow keys. */
  release: () => void;
  /** Arrow keys and Enter. */
  onKeyDown: (event: KeyboardEvent) => void;
  submit: () => void;
}

export const optionId = (fieldId: string, index: number) => `${fieldId}-option-${index}`;
export const listId = (fieldId: string) => `${fieldId}-list`;

/** The next line for an arrow key; before the first and after the last one is the field itself. */
function step(options: SearchOption[], active: SearchOption | null, by: 1 | -1) {
  const lines = [null, ...options];
  const at = active ? options.indexOf(active) + 1 : 0;
  return lines[(at + by + lines.length) % lines.length]?.key ?? null;
}

/** A category or product has no words of its own search, so its name is remembered. */
export function rememberOption(option: SearchOption) {
  if (option.kind === 'category') rememberSearch(option.category.name);
  if (option.kind === 'product') rememberSearch(option.product.name);
}

/** The search field and its suggestions, for the desktop panel and the phone screen alike. */
export function useSearchField({
  initial,
  open,
  leave
}: {
  initial: string;
  open: boolean;
  /** Goes to a page and closes the panel. */
  leave: (href: string, to: Destination) => void;
}): SearchField {
  const id = useId();
  const [typed, setTyped] = useState(initial);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const online = useOnline();
  const recent = useRecentSearches();
  const enough = enoughLetters(typed);
  const { data, isError, isLoading } = useSuggestions(typed, open && online && enough);
  const slow = useDelayedFlag(isLoading);

  function panelState(): PanelState {
    if (!enough) return { kind: 'start' };
    if (!online) return { kind: 'offline' };
    if (isError) return { kind: 'failed' };
    if (data) {
      const options = optionsFor(typed, data, recent);
      if (options.length === 0) return { kind: 'none' };
      return { kind: 'list', options, didYouMean: data.did_you_mean, place: data.place };
    }
    return { kind: slow ? 'loading' : 'start' };
  }
  const panel = panelState();
  const options = panel.kind === 'list' ? panel.options : [];
  const active = options.find((option) => option.key === activeKey) ?? null;
  const shown = active && 'words' in active ? active.words : typed;

  function submit() {
    if (active) {
      rememberOption(active);
      leave(active.href, active.to);
      return;
    }
    const words = cleanWords(typed);
    leave(searchPath(words), { kind: 'search', words });
  }

  return {
    id,
    typed,
    shown,
    panel,
    active,
    type: (text) => {
      setActiveKey(null);
      setTyped(text.slice(0, MAX_LETTERS));
    },
    release: () => setActiveKey(null),
    onKeyDown: (event) => {
      // Enter also ends the writing of a word on some keyboards.
      if (event.nativeEvent.isComposing) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        submit();
      }
      if (options.length > 0 && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
        event.preventDefault();
        setActiveKey(step(options, active, event.key === 'ArrowDown' ? 1 : -1));
      }
    },
    submit
  };
}
