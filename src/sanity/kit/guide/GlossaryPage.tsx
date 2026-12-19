// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// The glossary, A to Z (PORTS.md card 243)
// =============================================================================
// Every word has an address, /studio/site-guide/glossary/<word>, which the cards, the search
// and "Copy a link" use. Arriving at one shows it in the full list, marked.
// =============================================================================

import { useContext, useEffect, useRef, useState } from 'react';
import { CloseIcon } from '@sanity/icons/Close';
import { SearchIcon } from '@sanity/icons/Search';
import {
  byLetter,
  GLOSSARY_SLUG,
  searchGlossary,
  type GlossaryTerm,
} from '../../../lib/guide-glossary';
import { searchWords } from '../../../lib/guide-wiki';
import { headingSlug } from '../../../lib/studio-kit';
import type { KitGuide } from '../types';
import { KitScope } from '../ui';
import { glossaryFor } from './glossary';
import { CopyLink } from './GuidePage';
import { GuideAnchor, guideHref, GuideLinks } from './links';

const letterId = (letter: string) => `wk-letter-${letter === '#' ? 'other' : letter}`;

export function GlossaryPage({
  guides,
  helper,
  helperHref,
  siteName,
  section,
}: {
  guides: KitGuide[];
  helper: string;
  helperHref?: string;
  siteName: string;
  /** The word to open at. */
  section?: string;
}) {
  const { terms } = glossaryFor(guides);
  const [find, setFind] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const typed = searchWords(find).length > 0;
  const { named, meant } = searchGlossary(terms, find);
  const shown = typed ? terms.filter((t) => named.includes(t) || meant.includes(t)) : terms;
  const groups = byLetter(shown);
  const here = section ? headingSlug(section) : undefined;
  // A word's address shows the whole list, whatever was being looked up.
  useEffect(() => {
    if (here) setFind('');
  }, [here]);
  return (
    <KitScope className="ui-wk">
      <article className="wk-article wk-glossary">
        <p className="ui-print-only wk-letterhead">
          <strong>{siteName}</strong>
          <span>Site Guide: Glossary.</span>
        </p>
        <header className="wk-top">
          <h1 tabIndex={-1}>Glossary</h1>
          <p className="wk-top__lead">
            What the words in this Studio and its guides mean. In a guide, a word with dots under it
            opens its meaning.
          </p>
        </header>
        <div className="wk-glossary__find" data-kit-noprint="">
          <label htmlFor="wk-find-word">Find a word</label>
          <div className="wk-search__box">
            <SearchIcon />
            <input
              ref={input}
              id="wk-find-word"
              type="text"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              spellCheck={false}
              value={find}
              onChange={(e) => setFind(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setFind('');
              }}
            />
            {find && (
              <button
                type="button"
                aria-label="Clear"
                onClick={() => {
                  setFind('');
                  input.current?.focus();
                }}
              >
                <CloseIcon />
              </button>
            )}
          </div>
          <p role="status" className={typed ? 'wk-search__count' : 'ui-sr'}>
            {typed &&
              (shown.length
                ? `${shown.length} ${shown.length === 1 ? 'word' : 'words'}`
                : `Nothing for "${find.trim()}". Try part of the word, or ask ${helper}.`)}
          </p>
        </div>
        {!typed && groups.length > 1 && (
          <nav className="wk-letters" aria-label="Jump to a letter" data-kit-noprint="">
            {groups.map((g) => (
              <a
                key={g.letter}
                href={`#${letterId(g.letter)}`}
                onClick={(e) => {
                  // The address bar belongs to the word, so move without changing it.
                  e.preventDefault();
                  const h = document.getElementById(letterId(g.letter));
                  h?.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior });
                  h?.focus({ preventScroll: true });
                }}
              >
                {g.letter}
              </a>
            ))}
          </nav>
        )}
        {groups.map((g) => (
          <section key={g.letter} className="wk-letter" aria-labelledby={letterId(g.letter)}>
            <h2 id={letterId(g.letter)} tabIndex={-1}>
              {g.letter}
            </h2>
            <dl>
              {g.terms.map((t) => (
                <Entry key={t.id} term={t} here={t.id === here && !typed} />
              ))}
            </dl>
          </section>
        ))}
        <footer className="wk-foot">
          <p className="wk-ask">
            A word missing? Ask {helperHref ? <a href={helperHref}>{helper}</a> : helper} to add it.
          </p>
        </footer>
      </article>
    </KitScope>
  );
}

function Entry({ term, here }: { term: GlossaryTerm; here: boolean }) {
  const links = useContext(GuideLinks);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!here) return;
    box.current?.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
    // After the page's own first focus, so ours wins.
    const timer = window.setTimeout(
      () => box.current?.querySelector('dt')?.focus({ preventScroll: true }),
      80,
    );
    return () => window.clearTimeout(timer);
  }, [here]);
  return (
    <div ref={box} className="wk-entry" data-here={here ? '' : undefined}>
      <dt tabIndex={-1}>
        {term.word}
        <CopyLink href={guideHref(links, GLOSSARY_SLUG, term.id).href} to={term.word} />
      </dt>
      <dd>
        <p>{term.means}</p>
        {term.more && <p className="wk-entry__more">{term.more}</p>}
        {term.also.length > 0 && (
          <p className="wk-entry__also">{`Also called: ${term.also.join(', ')}`}</p>
        )}
        {term.guide && (
          <p data-kit-noprint="">
            Guide:{' '}
            <GuideAnchor slug={term.guide.slug} section={term.guide.section}>
              {term.guide.title}
            </GuideAnchor>
          </p>
        )}
      </dd>
    </div>
  );
}
