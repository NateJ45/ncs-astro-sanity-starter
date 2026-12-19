// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// The glossary this Studio has: the shared words with the site's own over them (PORTS.md card
// 243). Worked out once for each list of guides, which a Studio has one of.

import {
  glossaryMatcher,
  resolveGlossary,
  type GlossaryMatcher,
  type GlossaryTerm,
} from '../../../lib/guide-glossary';
import { STUDIO_GLOSSARY } from '../../../lib/studio-glossary';
import { GLOSSARY, GLOSSARY_LEAVE_OUT } from '../../guides/glossary';
import type { KitGuide } from '../types';

const made = new WeakMap<KitGuide[], { terms: GlossaryTerm[]; matcher: GlossaryMatcher }>();

export function glossaryFor(guides: KitGuide[]) {
  let g = made.get(guides);
  if (!g) {
    const terms = resolveGlossary(STUDIO_GLOSSARY, GLOSSARY, GLOSSARY_LEAVE_OUT, guides);
    g = { terms, matcher: glossaryMatcher(terms) };
    made.set(guides, g);
  }
  return g;
}
