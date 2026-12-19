// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// The Site Guide's glossary: the pure rules (PORTS.md card 243)
// =============================================================================
// Two lists make one glossary: the words every Studio shares (studio-glossary.ts) and the
// site's own (src/sanity/guides/glossary.ts), which can also reword or leave out a shared one.
//   resolveGlossary()  the two lists as one, A to Z;
//   markGuide()        a guide's blocks with the first use of each word marked, and which
//                      words those were (for the cards, and for the list printed at the end);
//   searchGlossary()   the words a search finds;
//   glossaryProblems() what is wrong with the site's list, for the test.
// Nobody marks a word by hand: it is found when the page is drawn. How to write an entry:
// docs/agent/studio-guides.md, "The glossary". The screens are in src/sanity/kit/guide/.
// =============================================================================

import { findGuide, inlineParts, type InlinePart } from './studio-look.ts';
import { headingSlug } from './studio-kit.ts';
import {
  blocksOf,
  guideContents,
  isSection,
  searchWords,
  stepSee,
  stepText,
  type GuideStep,
  type KitGuideBlock,
  type WikiGuide,
} from './guide-wiki.ts';

export interface GlossaryEntry {
  /** The word as it reads in a sentence, with a capital: "Alt text". */
  word: string;
  /**
   * What it means, in a sentence or two of plain words. Shown on the card. Only an entry that
   * rewords a shared word may leave it out, and then the shared meaning stays.
   */
  means?: string;
  /** More detail, on the glossary page only. */
  more?: string;
  /** Other ways people write it. Plurals are found without being listed. */
  also?: string[];
  /** The guide about it: 'slug' or 'slug#Heading'. */
  guide?: string;
  /** false: in the glossary, but never underlined in a guide (for everyday words). */
  mark?: boolean;
}

export interface GlossaryTerm extends Omit<GlossaryEntry, 'guide' | 'means'> {
  means: string;
  /** Its address: /studio/site-guide/glossary/<id>. */
  id: string;
  also: string[];
  guide?: { slug: string; section?: string; title: string };
}

/** The glossary's place in the Site Guide. No guide may use this slug. */
export const GLOSSARY_SLUG = 'glossary';

/** The longest a meaning may be and still fit a small card. */
export const MEANS_MAX = 220;

const key = (w: string): string => w.trim().replace(/\s+/g, ' ').toLowerCase();

export function resolveGlossary(
  shared: readonly GlossaryEntry[],
  own: readonly GlossaryEntry[],
  leaveOut: readonly string[],
  guides: readonly Pick<WikiGuide, 'slug' | 'title'>[],
): GlossaryTerm[] {
  const out = new Set(leaveOut.map(key));
  const mine = new Map(own.map((e) => [key(e.word), e]));
  const all: GlossaryEntry[] = [
    ...own.map((e) => ({ ...shared.find((s) => key(s.word) === key(e.word)), ...e })),
    ...shared
      .filter((s) => !out.has(key(s.word)) && !mine.has(key(s.word)))
      // A site's own word wins over another spelling of a shared one.
      .map((s) => ({ ...s, also: s.also?.filter((a) => !mine.has(key(a))) })),
  ];
  return all
    .map(({ guide, ...e }): GlossaryTerm => {
      const [slug, section] = (guide ?? '').split('#');
      const about = slug ? findGuide([...guides], slug) : undefined;
      return {
        ...e,
        means: e.means ?? '',
        id: headingSlug(e.word),
        also: e.also ?? [],
        ...(about
          ? { guide: { slug: about.slug, title: about.title, ...(section ? { section } : {}) } }
          : {}),
      };
    })
    .sort((a, b) => a.word.localeCompare(b.word, 'en', { sensitivity: 'base' }));
}

// -----------------------------------------------------------------------------
// Finding the words in a guide
// -----------------------------------------------------------------------------

/** A word and its plural, as the last word of a phrase takes it: "Web address", "Web addresses". */
export function withPlural(word: string): string[] {
  const w = key(word);
  if (/[^aeiou]y$/.test(w)) return [w, `${w.slice(0, -1)}ies`];
  return [w, /(s|x|z|ch|sh)$/.test(w) ? `${w}es` : `${w}s`];
}

export interface GlossaryMatcher {
  find: RegExp | null;
  byWord: Map<string, GlossaryTerm>;
}

export function glossaryMatcher(terms: readonly GlossaryTerm[]): GlossaryMatcher {
  const byWord = new Map<string, GlossaryTerm>();
  const add = (words: string[], t: GlossaryTerm) => {
    for (const w of words) if (w && !byWord.has(w)) byWord.set(w, t);
  };
  // Names before other spellings, so a word that is a term never opens another one's card.
  for (const t of terms) add(withPlural(t.word), t);
  for (const t of terms) add(t.also.flatMap(withPlural), t);
  const words = [...byWord.keys()].sort((a, b) => b.length - a.length);
  if (!words.length) return { find: null, byWord };
  const any = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+'));
  // Whole words only: no letter, number or hyphen touching either end.
  return {
    find: new RegExp(`(?<![\\p{L}\\p{N}-])(?:${any.join('|')})(?![\\p{L}\\p{N}-])`, 'giu'),
    byWord,
  };
}

// A marked word travels inside the guide's own string, between characters no keyboard types,
// so every block goes on being drawn exactly as before: OPEN id MID words CLOSE.
const OPEN = '\uE000';
const MID = '\uE001';
const CLOSE = '\uE002';

export type TermPiece = { text: string; id?: string };

/** A string from markGuide(), cut into plain words and marked ones. */
export function termPieces(text: string): TermPiece[] {
  if (!text.includes(OPEN)) return [{ text }];
  return text
    .split(new RegExp(`(${OPEN}[^${CLOSE}]*${CLOSE})`))
    .filter((p) => p !== '')
    .map((p) => {
      if (!p.startsWith(OPEN)) return { text: p };
      const [id, words] = p.slice(1, -1).split(MID);
      return { id, text: words };
    });
}

/**
 * A guide's blocks with the first use of each glossary word marked, in reading order, and the
 * words found. Headings, fold-out titles, table headings, links, names in backticks, words to
 * copy, quotes and boxes to tick are left alone.
 */
export function markGuide(
  guide: Pick<WikiGuide, 'body'>,
  { find, byWord }: GlossaryMatcher,
): { body: KitGuideBlock[]; words: GlossaryTerm[] } {
  const body = blocksOf(guide);
  const words: GlossaryTerm[] = [];
  if (!find) return { body, words };
  let seen = new Set<string>();
  const plain = (text: string): string =>
    text.replace(find, (hit) => {
      const term = byWord.get(key(hit));
      if (!term || seen.has(term.id)) return hit;
      seen.add(term.id);
      if (term.mark === false) return hit;
      if (!words.includes(term)) words.push(term);
      return `${OPEN}${term.id}${MID}${hit}${CLOSE}`;
    });
  const written: Record<InlinePart['kind'], (p: InlinePart) => string> = {
    text: (p) => plain(p.text),
    bold: (p) => `**${plain(p.text)}**`,
    aside: (p) => `_${plain(p.text)}_`,
    button: (p) => `\`${p.text}\``,
    link: (p) => (p.kind === 'link' ? `[${p.text}](${p.href})` : p.text),
  };
  const mark = (text: string): string =>
    inlineParts(text)
      .map((p) => written[p.kind](p))
      .join('');
  const step = (s: GuideStep): GuideStep => {
    if (typeof s === 'string') return mark(s);
    const text = mark(stepText(s));
    return s.see ? { text, see: mark(stepSee(s)) } : { text };
  };
  const block = (b: KitGuideBlock): KitGuideBlock => {
    switch (b.kind) {
      case 'p':
      case 'callout':
        return { ...b, text: mark(b.text) };
      case 'steps':
        return { ...b, items: b.items.map(step) };
      case 'bullets':
        return { ...b, items: b.items.map(mark) };
      case 'fold': {
        // Most people never open it, so a word first met in here is marked again on the page.
        const before = seen;
        seen = new Set(before);
        const inside = b.body.map(block);
        seen = before;
        return { ...b, body: inside };
      }
      case 'table':
        return { ...b, rows: b.rows.map((r) => r.map(mark)) };
      default:
        return b;
    }
  };
  return { body: body.map(block), words };
}

// -----------------------------------------------------------------------------
// Finding a word
// -----------------------------------------------------------------------------

/** The terms whose name (or other spelling) holds what was typed, then those whose meaning does. */
export function searchGlossary(
  terms: readonly GlossaryTerm[],
  query: string,
): { named: GlossaryTerm[]; meant: GlossaryTerm[] } {
  const typed = searchWords(query);
  if (!typed.length) return { named: [], meant: [] };
  const holds = (text: string) => typed.every((t) => text.toLowerCase().includes(t));
  const named = terms.filter((t) => [t.word, ...t.also].some(holds));
  const meant = terms.filter((t) => !named.includes(t) && holds(`${t.means} ${t.more ?? ''}`));
  return { named, meant };
}

/** What was typed is a glossary word, or the start of one. */
export function isWordSearch(term: GlossaryTerm, query: string): boolean {
  const q = key(query);
  return q.length > 2 && [term.word, ...term.also].flatMap(withPlural).some((w) => w.startsWith(q));
}

/** The terms under their first letter. */
export function byLetter(terms: readonly GlossaryTerm[]) {
  const out: { letter: string; terms: GlossaryTerm[] }[] = [];
  for (const t of terms) {
    const first = t.word.charAt(0).toUpperCase();
    const letter = /[A-Z]/.test(first) ? first : '#';
    const group = out.find((g) => g.letter === letter);
    if (group) group.terms.push(t);
    else out.push({ letter, terms: [t] });
  }
  return out;
}

// -----------------------------------------------------------------------------
// What the test checks
// -----------------------------------------------------------------------------

/** Every fault in a list of entries, each in words that say what to fix. */
export function glossaryProblems(
  entries: readonly GlossaryEntry[],
  guides?: readonly WikiGuide[],
): string[] {
  const wrong: string[] = [];
  const owner = new Map<string, string>();
  for (const e of entries) {
    const say = (what: string) => wrong.push(`"${e.word}": ${what}`);
    if (!e.word.trim()) say('has no word');
    const means = e.means ?? '';
    if (!means.trim()) say('has no meaning');
    if (means.length > MEANS_MAX)
      say(`its meaning is ${means.length} characters; keep it under ${MEANS_MAX}`);
    for (const text of [means, e.more ?? '']) {
      if (/[`*[\]]/.test(text)) say('write it in plain words, with no marks or links');
      if (text.includes('\u2014')) say('has an em-dash');
    }
    for (const w of new Set([e.word, ...(e.also ?? [])].map(key))) {
      const first = owner.get(w);
      if (first !== undefined) say(`"${w}" is already in the list, under "${first}"`);
      else owner.set(w, e.word);
    }
    if (!e.guide || !guides) continue;
    const [slug, section] = e.guide.split('#');
    const about = findGuide([...guides], slug);
    if (!about) say(`"${slug}" is not a guide`);
    else if (section && !guideContents(about).some((h) => isSection(section, h.text)))
      say(`"${section}" is not a heading in ${slug}`);
  }
  return wrong;
}
