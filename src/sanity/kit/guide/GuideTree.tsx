// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// The contents: every guide as a tree, and "On this page" (PORTS.md card 242)
// =============================================================================

import { useContext, useEffect, useState, type MouseEvent } from 'react';
import { ChevronRightIcon } from '@sanity/icons/ChevronRight';
import { GLOSSARY_SLUG } from '../../../lib/guide-glossary';
import { guideContents, guideTree } from '../../../lib/guide-wiki';
import { headingSlug } from '../../../lib/studio-kit';
import type { KitGuide } from '../types';
import { GuideAnchor, guideHref, GuideLinks } from './links';

export function GuideTree({
  guides,
  categories,
  current,
  inGlossary,
  heading,
  onJump,
}: {
  guides: KitGuide[];
  categories: readonly string[];
  current?: KitGuide;
  /** The glossary is the page that is open. */
  inGlossary?: boolean;
  /** The heading being read, marked under the open page where there is no room at the right. */
  heading?: string;
  onJump: (heading: string) => void;
}) {
  const tree = guideTree(guides, categories);
  const here = current?.category ?? (inGlossary ? undefined : tree[0]?.title);
  const [open, setOpen] = useState<string[]>(here ? [here] : []);
  // The section you are in is open. The ones you opened stay as you left them.
  useEffect(() => {
    if (here) setOpen((now) => (now.includes(here) ? now : [...now, here]));
  }, [here]);
  return (
    <nav className="wk-tree" aria-label="All guides">
      <ul>
        {tree.map((s) => {
          const isOpen = open.includes(s.title);
          return (
            <li key={s.title}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() =>
                  setOpen(isOpen ? open.filter((t) => t !== s.title) : [...open, s.title])
                }
              >
                <ChevronRightIcon />
                {s.title}
              </button>
              {isOpen &&
                s.parts.map((part) => (
                  <div key={part.title ?? ''} className={part.title ? 'wk-tree__group' : undefined}>
                    {part.title && <p id={`wk-group-${headingSlug(part.title)}`}>{part.title}</p>}
                    <ul
                      aria-labelledby={
                        part.title ? `wk-group-${headingSlug(part.title)}` : undefined
                      }
                    >
                      {part.guides.map((g) => {
                        const on = g.slug === current?.slug;
                        return (
                          <li key={g.slug}>
                            <GuideAnchor slug={g.slug} current={on}>
                              <span>{g.title}</span>
                            </GuideAnchor>
                            {on && (
                              <OnThisPage guide={g} heading={heading} onJump={onJump} nested />
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
            </li>
          );
        })}
        <li className="wk-tree__glossary">
          <GuideAnchor slug={GLOSSARY_SLUG} current={inGlossary}>
            Glossary
          </GuideAnchor>
        </li>
      </ul>
    </nav>
  );
}

/** The page's headings. The one being read is marked. */
export function OnThisPage({
  guide,
  heading,
  onJump,
  nested,
}: {
  guide: KitGuide;
  heading?: string;
  onJump: (heading: string) => void;
  nested?: boolean;
}) {
  const links = useContext(GuideLinks);
  const items = guideContents(guide);
  if (items.length < 2) return null;
  const list = (
    <ul className="wk-toc">
      {items.map((h) => (
        <li key={h.slug}>
          <a
            href={guideHref(links, guide.slug, h.text).href}
            aria-current={h.text === heading ? 'location' : undefined}
            onClick={(e: MouseEvent) => {
              if (e.metaKey || e.ctrlKey) return;
              e.preventDefault();
              onJump(h.text);
            }}
          >
            {h.text}
          </a>
        </li>
      ))}
    </ul>
  );
  return nested ? (
    list
  ) : (
    <nav aria-labelledby="wk-toc-title">
      <h2 id="wk-toc-title" className="wk-side__title">
        On this page
      </h2>
      {list}
    </nav>
  );
}
