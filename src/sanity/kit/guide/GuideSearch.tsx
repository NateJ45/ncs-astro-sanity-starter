// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Search the guides: every word, with the line that matched (PORTS.md card 242)
// =============================================================================
// The rules are searchGuides() in src/lib/guide-wiki.ts. Keys: up and down move, Enter opens,
// Escape clears (and, in the sheet, a second Escape closes it). Focus stays in the box.
// =============================================================================

import { useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { CloseIcon } from '@sanity/icons/Close';
import { SearchIcon } from '@sanity/icons/Search';
import { markWords, searchGuides, searchWords } from '../../../lib/guide-wiki';
import type { KitGuide } from '../types';
import { guideHref, GuideLinks } from './links';

export function GuideSearch({
  guides,
  helper,
  query,
  onQuery,
  onPick,
  autoFocus,
}: {
  guides: KitGuide[];
  helper: string;
  query: string;
  onQuery: (query: string) => void;
  /** After a guide was opened from the list. */
  onPick?: () => void;
  autoFocus?: boolean;
}) {
  const links = useContext(GuideLinks);
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const typed = searchWords(query).length > 0;
  const hits = useMemo(() => searchGuides(guides, query), [guides, query]);
  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    if (autoFocus) input.current?.focus();
  }, [autoFocus]);
  const row = (i: number) => list.current?.children[i]?.querySelector('a');
  const move = (to: number) => {
    const next = (to + hits.length) % hits.length;
    setActive(next);
    row(next)?.scrollIntoView({ block: 'nearest' });
  };
  return (
    <div className="wk-search" role="search">
      <div className="wk-search__box">
        <SearchIcon />
        <input
          ref={input}
          type="text"
          role="combobox"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
          aria-label="Search the guides"
          aria-expanded={typed && hits.length > 0}
          aria-controls={`${id}-list`}
          aria-activedescendant={typed && hits[active] ? `${id}-${active}` : undefined}
          placeholder="Search the guides"
          value={query}
          onChange={(e) => onQuery(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && query) {
              e.preventDefault();
              e.stopPropagation();
              onQuery('');
            }
            if (!typed || !hits.length) return;
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              move(active + (e.key === 'ArrowDown' ? 1 : -1));
            }
            if (e.key === 'Enter') {
              e.preventDefault();
              row(active)?.click();
            }
          }}
        />
        {query && (
          <button
            type="button"
            aria-label="Clear the search"
            onClick={() => {
              onQuery('');
              input.current?.focus();
            }}
          >
            <CloseIcon />
          </button>
        )}
      </div>
      <p role="status" className={typed ? 'wk-search__count' : 'ui-sr'}>
        {typed &&
          (hits.length
            ? `${hits.length} ${hits.length === 1 ? 'guide' : 'guides'}`
            : `Nothing for "${query.trim()}". Try one word, like "photo", or ask ${helper}.`)}
      </p>
      <ul
        ref={list}
        id={`${id}-list`}
        role="listbox"
        aria-label="Guides found"
        className="wk-rows wk-search__hits"
        hidden={!typed || !hits.length}
      >
        {hits.map((h, i) => {
          const link = guideHref(links, h.guide.slug, h.section);
          return (
            <li key={h.guide.slug} role="presentation">
              <a
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === active}
                tabIndex={-1}
                href={link.href}
                onMouseMove={() => i !== active && setActive(i)}
                onClick={(e) => {
                  link.onClick(e);
                  if (!e.metaKey && !e.ctrlKey) onPick?.();
                }}
              >
                <span className="wk-rows__title">{h.guide.title}</span>
                <span className="wk-rows__line">
                  {markWords(h.line, query).map((w, k) =>
                    w.hit ? <mark key={k}>{w.text}</mark> : w.text,
                  )}
                </span>
                <span className="wk-rows__where">
                  {[h.guide.category, h.section].filter(Boolean).join(' / ')}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
