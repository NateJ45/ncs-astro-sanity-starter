// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// One guide, as a page in the Site Guide (PORTS.md cards 41, 128 and 242)
// =============================================================================
// The top of the page (a small icon, the title, one line, then how long it takes to read and
// when it was last checked), the blocks in one reading column, and the foot: related guides,
// who to ask, the guide before and the one after.
//
// Plain props, no Studio hooks: GuideTool, the site's GuideView (the desk, "Help for this page"
// and a field's "How to") and the test bench all hand in the link maker.
// =============================================================================

import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { LinkIcon } from '@sanity/icons/Link';
import { markGuide } from '../../../lib/guide-glossary';
import {
  checkedOn,
  isSection,
  neighbours,
  plainText,
  readMinutes,
  relatedGuides,
  type KitGuideBlock,
} from '../../../lib/guide-wiki';
import { guideMeaning } from '../../../lib/studio-look';
import { guideSectionId } from '../../../lib/studio-kit';
import type { KitGuide } from '../types';
import { ArtTile, KitScope } from '../ui';
import { Checklist, GuideBlock } from './GuideBlocks';
import { glossaryFor } from './glossary';
import { GuideWords } from './GuideTerm';
import { GuideAnchor, guideHref, GuideLinks, GuideText, type LinkMaker } from './links';
import { WIKI_CSS } from './wikiCss';

export type { KitGuideBlock } from '../../../lib/guide-wiki';
export type { LinkMaker } from './links';

export interface GuidePageProps {
  guide: KitGuide;
  /** Every guide, for links, related guides, and before and after. */
  guides: KitGuide[];
  /** The sections in order. Without them the page has no "previous" and "next". */
  categories?: readonly string[];
  /** Who to ask ("Nathan"). */
  helper: string;
  /** Where "ask" goes, such as a mailto: address. Without it the name is plain words. */
  helperHref?: string;
  /** The site's name, for the printed letterhead. */
  siteName: string;
  /** Opens another guide in place. Without it, links go to the Site Guide's own address. */
  onOpen?: (slug: string, section?: string) => void;
  /** Turns a place in the Studio into a router link. */
  linkTo?: LinkMaker;
  /** 'panel' for the narrow "Help for this page" and "How to": a smaller top, a shorter foot. */
  variant?: 'page' | 'panel';
  /** A heading or fold-out to open at (its words, or the end of its address). Unknown: ignored. */
  section?: string;
}

const DIY = {
  self: () => 'You can do this yourself',
  ask: (helper: string) => `Ask ${helper} first`,
  mixed: (helper: string) => `Some of this needs ${helper}`,
};

export function GuidePage(props: GuidePageProps) {
  const { guide, guides, categories, helper, helperHref, siteName, onOpen, linkTo } = props;
  const { variant = 'page', section } = props;
  const panel = variant === 'panel';
  const { wiki } = useContext(GuideLinks);
  const { body, words, known } = useMemo(() => {
    const { terms, matcher } = glossaryFor(guides);
    return {
      ...markGuide(guide, matcher),
      known: { slug: guide.slug, byId: new Map(terms.map((t) => [t.id, t])) },
    };
  }, [guide, guides]);
  const checked = checkedOn(guide.checked);
  const minutes = readMinutes(guide);
  const related = relatedGuides(guide, guides);
  const { previous, next } =
    categories && !panel ? neighbours(guides, categories, guide.slug) : { previous: undefined };
  const today = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const meta = [
    `${minutes} min read`,
    checked && `Checked ${checked}`,
    guide.diy && DIY[guide.diy](helper),
  ].filter(Boolean) as string[];

  return (
    <KitScope className="ui-wk">
      <style>{WIKI_CSS}</style>
      <GuideLinks.Provider value={{ onOpen, linkTo, wiki }}>
        <article className="wk-article" data-panel={panel ? '' : undefined}>
          <p className="ui-print-only wk-letterhead">
            <strong>{siteName}</strong>
            <span>{`Site Guide: ${guide.category}. Printed ${today}.`}</span>
          </p>
          <header className="wk-top">
            <ArtTile meaning={guideMeaning(guide.icon)} size={panel ? 30 : 36} />
            <h1 id={`guide-${guide.slug}`} tabIndex={-1}>
              {guide.title}
            </h1>
            <p className="wk-top__lead">
              <GuideText text={guide.lead} />
            </p>
            <ul className="wk-top__meta">
              {meta.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
            {(guide.takes || guide.cost) && (
              <dl className="wk-facts">
                {guide.takes && (
                  <div>
                    <dt>Takes</dt>
                    <dd>
                      <GuideText text={guide.takes} />
                    </dd>
                  </div>
                )}
                {guide.cost && (
                  <div>
                    <dt>Costs</dt>
                    <dd>
                      <GuideText text={guide.cost} />
                    </dd>
                  </div>
                )}
              </dl>
            )}
            {guide.ready && guide.ready.length > 0 && (
              <div className="wk-ready">
                <h2>Have ready</h2>
                <Checklist slug={`${guide.slug}:ready`} items={guide.ready} doneWord="ready" />
              </div>
            )}
          </header>
          <div className="wk-body">
            <GuideWords.Provider value={known}>
              {body.map((b: KitGuideBlock, i) =>
                b.kind === 'h' ? (
                  <Heading key={i} guide={guide} text={b.text} section={section} panel={panel} />
                ) : (
                  <GuideBlock key={i} slug={guide.slug} block={b} section={section} />
                ),
              )}
            </GuideWords.Provider>
          </div>
          {/* Paper has no cards to open, so it gets the meanings written out. */}
          {words.length > 0 && (
            <section className="ui-print-only wk-words">
              <h2>What the words mean</h2>
              <dl>
                {[...words]
                  .sort((a, b) => a.word.localeCompare(b.word, 'en'))
                  .map((t) => (
                    <div key={t.id}>
                      <dt>{t.word}</dt>
                      <dd>{t.means}</dd>
                    </div>
                  ))}
              </dl>
            </section>
          )}
          <footer className="wk-foot">
            {related.length > 0 && (
              <section aria-labelledby={`guide-${guide.slug}-related`}>
                <h2 id={`guide-${guide.slug}-related`}>Related guides</h2>
                <ul className="wk-rows">
                  {related.map((g) => (
                    <li key={g.slug}>
                      <GuideAnchor slug={g.slug}>
                        <span className="wk-rows__title">{g.title}</span>
                        <span className="wk-rows__line">{plainText(g.lead)}</span>
                      </GuideAnchor>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {!panel && (
              <p className="wk-ask">
                Still stuck? Ask {helperHref ? <a href={helperHref}>{helper}</a> : helper}.
              </p>
            )}
            {(previous || next) && (
              <nav className="wk-turn" aria-label="Previous and next guide" data-kit-noprint="">
                {previous && (
                  <GuideAnchor slug={previous.slug} className="wk-turn__previous">
                    <span>Previous</span>
                    <strong>{previous.title}</strong>
                  </GuideAnchor>
                )}
                {next && (
                  <GuideAnchor slug={next.slug} className="wk-turn__next">
                    <span>Next</span>
                    <strong>{next.title}</strong>
                  </GuideAnchor>
                )}
              </nav>
            )}
          </footer>
        </article>
      </GuideLinks.Provider>
    </KitScope>
  );
}

/** A heading with an address of its own. The page opens at it when `section` names it. */
function Heading({
  guide,
  text,
  section,
  panel,
}: {
  guide: KitGuide;
  text: string;
  section?: string;
  panel: boolean;
}): ReactNode {
  const ref = useRef<HTMLHeadingElement>(null);
  const wanted = isSection(section, text);
  useEffect(() => {
    const h = ref.current;
    if (!wanted || !h) return;
    h.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior });
    // After a dialog's own first focus (it runs after ours), so ours wins.
    const timer = window.setTimeout(() => h.focus({ preventScroll: true }), 80);
    return () => window.clearTimeout(timer);
  }, [wanted]);
  return (
    <div className="wk-h">
      <h2 ref={ref} id={guideSectionId(guide.slug, text)} tabIndex={-1}>
        <GuideText text={text} />
      </h2>
      {!panel && (
        <GuideLinks.Consumer>
          {(links) => {
            const { href } = guideHref(links, guide.slug, text);
            return <CopyLink href={href} to={plainText(text)} />;
          }}
        </GuideLinks.Consumer>
      )}
    </div>
  );
}

/** The quiet button after a heading or a glossary word that copies its address. */
export function CopyLink({ href, to }: { href: string; to: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);
  return (
    <>
      <button
        type="button"
        className="wk-h__link"
        data-kit-noprint=""
        aria-label={`Copy a link to "${to}"`}
        onClick={() => {
          navigator.clipboard
            ?.writeText(new URL(href, window.location.href).href)
            .then(() => setCopied(true))
            .catch(() => {});
        }}
      >
        <LinkIcon />
      </button>
      <span role="status" className="wk-h__said">
        {copied ? 'Link copied' : ''}
      </span>
    </>
  );
}
