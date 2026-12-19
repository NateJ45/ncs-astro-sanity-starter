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
import { parseGuideLink } from '../../../lib/guide-wiki';
import type { StudioTarget } from '../../../lib/studio-kit';
import { UiChip } from '../ui';

export type LinkMaker = (target: StudioTarget) => {
  href: string;
  onClick: (event: MouseEvent) => void;
};

export interface GuideLinking {
  /** Opens a guide in place. Without it, links go to the Site Guide's own address. */
  onOpen?: (slug: string, section?: string) => void;
  /** Turns a place in the Studio into a router link. */
  linkTo?: LinkMaker;
}

export const GuideLinks = createContext<GuideLinking>({});

/** What to put on an <a> that opens a guide. */
export function guideHref({ onOpen, linkTo }: GuideLinking, slug: string, section?: string) {
  const link = linkTo?.({ tool: 'site-guide', guide: slug, section });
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
  const { href, onClick } = guideHref(useContext(GuideLinks), slug, section);
  return (
    <a
      className={className}
      href={href}
      onClick={onClick}
      aria-current={current ? 'page' : undefined}
    >
      {children}
    </a>
  );
}

/** Guide text: **bold**, `a thing you click`, _an aside_, [a link](guide:slug#Heading). */
export function GuideText({ text }: { text: string }) {
  return (
    <>
      {inlineParts(text).map((p, i) => {
        switch (p.kind) {
          case 'bold':
            return <strong key={i}>{p.text}</strong>;
          case 'button':
            return <UiChip key={i} name={p.text} />;
          case 'aside':
            return <em key={i}>{p.text}</em>;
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
            return <Fragment key={i}>{p.text}</Fragment>;
        }
      })}
    </>
  );
}
