// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// One of the site's large drawings (PORTS.md card 249)
// =============================================================================
//   <LargeArt moment="rest" />            120px, 96px on a narrow screen
//   <LargeArt moment="rest" small />      the 48px cut, in a card or a panel
//   <LargeArt moment="empty" type="event" />   that type's own drawing, if it has one
//
// It draws NOTHING when the site has no drawing for the moment, so a caller keeps what it
// showed before with hasLargeArt(). One large drawing to a screen; anything beside it is small.
// Never in a menu, a table row or a button, or beside an error. The picture says nothing a
// screen reader needs: the caller always shows its title in words.
// Which file and why: src/lib/studio-large-art.ts. How a site adds a set:
// docs/agent/studio-interface.md, "Large drawings".
// =============================================================================

import type { CSSProperties } from 'react';
import { useRootTheme } from '@sanity/ui';
import { artFile, largeArt, type ArtMoment } from '../lib/studio-large-art';

export const hasLargeArt = (moment: ArtMoment, type?: string): boolean =>
  largeArt(moment, type) !== null;

export function LargeArt({
  moment,
  type,
  small = false,
  on,
  className,
}: {
  moment: ArtMoment;
  /** The document type of an empty list. */
  type?: string;
  small?: boolean;
  /** The ground it stands on, when that is not the Studio's own scheme (a dark band in light). */
  on?: 'light' | 'dark';
  className?: string;
}) {
  const { scheme } = useRootTheme();
  const files = largeArt(moment, type);
  if (!files) return null;
  const px = small ? 48 : 120;
  const box: CSSProperties = {
    flex: 'none',
    width: small ? 48 : 'clamp(96px, 20vw, 120px)',
    height: 'auto',
    aspectRatio: '1',
    pointerEvents: 'none',
    userSelect: 'none',
  };
  return (
    <img
      data-large-art={moment}
      className={className}
      src={artFile(files, on ?? (scheme === 'dark' ? 'dark' : 'light'), small)}
      width={px}
      height={px}
      alt=""
      loading="lazy"
      decoding="async"
      draggable={false}
      style={box}
    />
  );
}
