// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// Ready-made starting points for the Studio interface
// =============================================================================
// Each one is only a piece of config (src/lib/studio-interface.ts): a different menu and a
// different Home, with no colors, because those come from the site's own brand. A site takes one
// in src/sanity/studioInterface.config.ts and changes anything on top:
//
//   export const studioInterfaceConfig = mergeInterface(LOOKS.ledger, { menu: { width: 240 } });
//
// On localhost, `?studio-look=ledger` shows any of them without an edit.
// =============================================================================
import type { StudioInterfaceConfig } from '../../lib/studio-interface';

export const LOOKS = {
  /** A dark menu with a bar marker; Home in three columns under a band. */
  classic: {},

  /** A pale menu with filled rows and no headings; Home is one calm column. */
  quiet: {
    menu: { treatment: 'light', marker: 'fill', headings: 'none', width: 232, markShape: 'plain' },
    home: { arrangement: 'focus', greeting: 'plain' },
  },

  /** A compact pale menu that keeps every list in view; Home is a wide column and a slim one. */
  ledger: {
    menu: {
      treatment: 'light',
      marker: 'bar',
      headings: 'plain',
      density: 'compact',
      width: 256,
      lists: 'always',
      markShape: 'square',
    },
    home: { arrangement: 'split', greeting: 'plain' },
    type: { corners: 3 },
  },

  /** A menu in the brand's accent with outlined rows; Home is an even grid of cards. */
  poster: {
    menu: { treatment: 'accent', marker: 'outline', headings: 'plain', width: 248, recent: 0 },
    home: { arrangement: 'board', greeting: 'filled' },
    type: { corners: 14 },
  },
} as const satisfies Record<string, StudioInterfaceConfig>;

export type LookName = keyof typeof LOOKS;
