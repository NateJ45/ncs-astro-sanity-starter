// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Links between guides, and the words of a guide (PORTS.md card 242)
// =============================================================================
// A guide is read in four places: the Site Guide tool, the desk, "Help for this page" and a
// field's "How to". In the tool a link changes the address; in the others it opens the next
// guide in the same small space. GuideLinks holds which, so no block has to know.
// =============================================================================

import { createContext, Fragment, useContext, type MouseEvent, type ReactNode } from 'react';
import { inlineParts } from '../../../lib/studio-look';
import { GLOSSARY_SLUG, termPieces } from '../../../lib/guide-glossary';
import { parseGuideLink } from '../../../lib/guide-wiki';
import type { StudioTarget } from '../../../lib/studio-kit';
import { UiChip } from '../ui';
import { GuideTerm } from './GuideTerm';

export type LinkMaker = (target: StudioTarget) => {
  href: string;
  onClick: (event: MouseEvent) => void;
};

export interface GuideLinking {
  /** Opens a guide in place. Without it, links go to the Site Guide's own address. */
  onOpen?: (slug: string, section?: string) => void;
  /** Turns a place in the Studio into a router link. */
  linkTo?: LinkMaker;
  /** The whole Site Guide is round this page, so the glossary opens in it (card 243). */
  wiki?: boolean;
}

/**
 * Beside a form there is no glossary page to turn to, and leaving the form would be worse, so
 * there it opens in a new tab.
 */
export const opensNewTab = ({ wiki }: GuideLinking, slug: string): boolean =>
  slug === GLOSSARY_SLUG && !wiki;

export const GuideLinks = createContext<GuideLinking>({});

/** What to put on an <a> that opens a guide. */
export function guideHref(links: GuideLinking, slug: string, section?: string) {
  const { onOpen, linkTo } = links;
  const link = linkTo?.({ tool: 'site-guide', guide: slug, section });
  if (opensNewTab(links, slug)) return { href: link?.href ?? '#', onClick: () => {} };
  if (!onOpen) return link ?? { href: '#', onClick: (e: MouseEvent) => e.preventDefault() };
  return {
    href: link?.href ?? '#',
    onClick: (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      onOpen(slug, section);
    },
  };
}

export function GuideAnchor({
  slug,
  section,
  className,
  current,
  children,
}: {
  slug: string;
  section?: string;
  className?: string;
  /** This is the page already open. */
  current?: boolean;
  children: ReactNode;
}) {
  const links = useContext(GuideLinks);
  const { href, onClick } = guideHref(links, slug, section);
  const away = opensNewTab(links, slug);
  return (
    <a
      {...(away ? { target: '_blank', rel: 'noopener' } : {})}
      className={className}
      href={href}
      onClick={onClick}
      aria-current={current ? 'page' : undefined}
    >
      {children}
      {away && <span className="ui-sr"> (opens in a new tab)</span>}
    </a>
  );
}

/** Words with the glossary's ones marked (markGuide() in src/lib/guide-glossary.ts). */
function Words({ text }: { text: string }) {
  return termPieces(text).map((p, i) =>
    p.id ? <GuideTerm key={i} id={p.id} text={p.text} /> : <Fragment key={i}>{p.text}</Fragment>,
  );
}

/** Guide text: **bold**, `a thing you click`, _an aside_, [a link](guide:slug#Heading). */
export function GuideText({ text }: { text: string }) {
  return (
    <>
      {inlineParts(text).map((p, i) => {
        switch (p.kind) {
          case 'bold':
            return (
              <strong key={i}>
                <Words text={p.text} />
              </strong>
            );
          case 'button':
            return <UiChip key={i} name={p.text} />;
          case 'aside':
            return (
              <em key={i}>
                <Words text={p.text} />
              </em>
            );
          case 'link': {
            const to = parseGuideLink(p.href);
            if (to?.to === 'guide')
              return (
                <GuideAnchor key={i} slug={to.slug} section={to.section}>
                  {p.text}
                </GuideAnchor>
              );
            return to ? (
              <a key={i} href={to.href} target="_blank" rel="noopener noreferrer">
                {p.text}
              </a>
            ) : (
              <Fragment key={i}>{p.text}</Fragment>
            );
          }
          default:
            return <Words key={i} text={p.text} />;
        }
      })}
    </>
  );
}
