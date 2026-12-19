// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// The Site Guide's first page (PORTS.md card 242)
// =============================================================================
// Search first. Then a short "Start here", the sections as plain lists of pages, and
// "Something's wrong?", which lists every fold-out a guide marked `fix`.
// =============================================================================

import { Fragment, useState, type ReactNode } from 'react';
import { GLOSSARY_SLUG } from '../../../lib/guide-glossary';
import { guideParts, guideTree, knownFixes, plainText, searchWords } from '../../../lib/guide-wiki';
import { findGuide } from '../../../lib/studio-look';
import type { KitGuide } from '../types';
import { GuideAnchor } from './links';
import { GuideSearch } from './GuideSearch';

/** A list that shows its first few and opens to show the rest. */
function Few<T>({
  items,
  max,
  children,
}: {
  items: T[];
  max: number;
  children: (item: T) => ReactNode;
}) {
  const [all, setAll] = useState(false);
  // One more is not worth a button.
  const cut = !all && items.length > max + 1;
  return (
    <>
      <ul className="wk-rows">{(cut ? items.slice(0, max) : items).map(children)}</ul>
      {cut && (
        <button type="button" className="wk-link" onClick={() => setAll(true)}>
          {`Show all ${items.length}`}
        </button>
      )}
    </>
  );
}

export interface GuideHomeProps {
  guides: KitGuide[];
  categories: readonly string[];
  helper: string;
  helperHref?: string;
  /** Slugs for "Start here". Default: the first four of the first section. */
  start?: string[];
  query: string;
  onQuery: (query: string) => void;
  /** Under the search box: the tours. */
  extra?: ReactNode;
  /** The address named a guide that is not here. */
  missing?: boolean;
}

export function GuideHome(props: GuideHomeProps) {
  const { guides, categories, helper, helperHref, start, query, onQuery, extra, missing } = props;
  const tree = guideTree(guides, categories);
  const first = start?.length
    ? start.map((s) => findGuide(guides, s)).filter((g): g is KitGuide => Boolean(g))
    : (tree[0]?.guides.slice(0, 4) ?? []);
  const fixes = knownFixes(guides);
  const searching = searchWords(query).length > 0;
  return (
    <div className="wk-home" data-tour="guide-index">
      <header className="wk-home__top">
        <h1>Site Guide</h1>
        <p>How to do every job on this website, step by step.</p>
      </header>
      {missing && (
        <p className="wk-home__missing" role="status">
          That guide has moved or is no longer here. Search for it below.
        </p>
      )}
      <GuideSearch guides={guides} helper={helper} query={query} onQuery={onQuery} />
      {!searching && (
        <>
          <p className="wk-home__words">
            Not sure what a word means? Look it up in the{' '}
            <GuideAnchor slug={GLOSSARY_SLUG}>glossary</GuideAnchor>.
          </p>
          {extra}
          <div className="wk-home__cols">
            <div className="wk-home__main">
              <section aria-labelledby="wk-start">
                <h2 id="wk-start">Start here</h2>
                <ul className="wk-rows wk-rows--roomy">
                  {first.map((g) => (
                    <li key={g.slug}>
                      <GuideAnchor slug={g.slug}>
                        <span className="wk-rows__title">{g.title}</span>
                        <span className="wk-rows__line">{plainText(g.lead)}</span>
                      </GuideAnchor>
                    </li>
                  ))}
                </ul>
              </section>
              <div className="wk-home__sections">
                {tree
                  // The first section mostly repeats the list above, so it keeps only the rest. The others
                  // are whole: somebody after a picture looks under Pictures.
                  .map((s, i) =>
                    i ? s : { ...s, guides: s.guides.filter((g) => !first.includes(g)) },
                  )
                  .filter((s) => s.guides.length > 0)
                  .map((s) => (
                    <section key={s.title} aria-label={s.title}>
                      <h2>{s.title === 'Start here' ? 'More to start with' : s.title}</h2>
                      {guideParts(s.guides).map((part) => (
                        <Fragment key={part.title ?? ''}>
                          {part.title && <h3>{part.title}</h3>}
                          <Few items={part.guides} max={10}>
                            {(g) => (
                              <li key={g.slug}>
                                <GuideAnchor slug={g.slug}>
                                  <span className="wk-rows__title">{g.title}</span>
                                </GuideAnchor>
                              </li>
                            )}
                          </Few>
                        </Fragment>
                      ))}
                    </section>
                  ))}
              </div>
            </div>
            <aside className="wk-home__side" aria-labelledby="wk-wrong">
              <h2 id="wk-wrong">Something&rsquo;s wrong?</h2>
              {fixes.length > 0 && (
                <Few items={fixes} max={8}>
                  {({ guide, problem }) => (
                    <li key={guide.slug + problem}>
                      <GuideAnchor slug={guide.slug} section={problem}>
                        <span className="wk-rows__title">{problem}</span>
                      </GuideAnchor>
                    </li>
                  )}
                </Few>
              )}
              <p className="wk-ask">
                Not here? Ask {helperHref ? <a href={helperHref}>{helper}</a> : helper}.
              </p>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
