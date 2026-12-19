// Safe to edit by hand
// =============================================================================
// This site's own words for the Site Guide's glossary (PORTS.md card 243)
// =============================================================================
// Words an editor meets in THIS Studio and may not know. The ones every Studio shares (draft,
// publish, slug and the like) are in src/lib/studio-glossary.ts and are already there.
//   - An entry with the same `word` as a shared one replaces what it gives.
//   - GLOSSARY_LEAVE_OUT drops shared words this Studio has no use for.
// How to write a good entry: docs/agent/studio-guides.md, "The glossary".
// =============================================================================

import type { GlossaryEntry } from '../../lib/guide-glossary.ts';

export const GLOSSARY: GlossaryEntry[] = [
  {
    word: 'Look',
    means: 'How a section is dressed: plain, quieter, or on the deep brand color.',
    guide: 'section-looks',
    // An everyday word, so it is in the glossary but never underlined.
    mark: false,
  },
  {
    word: 'RSVP',
    means: 'A reply from someone who says they are coming to an event.',
    guide: 'rsvps',
  },
  {
    word: 'Widget',
    means:
      'A piece of another service shown on your page, such as a booking calendar or a giving form.',
    also: ['embed'],
    guide: 'add-a-widget',
  },
];

/** Shared words to leave out, by `word`. */
export const GLOSSARY_LEAVE_OUT: string[] = [];
