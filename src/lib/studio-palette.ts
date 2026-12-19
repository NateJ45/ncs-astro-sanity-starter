// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// The Studio command palette's pure rules
// =============================================================================
// The palette (src/sanity/interface/shell/CommandPalette.tsx) lists places to go, things to
// make, things to do and the Site Guide's pages (card 242), plus documents found as you type. Everything that needs
// no React or Sanity lives here so it can be tested: how a typed phrase matches a
// label, how the rows are ranked and grouped, what is remembered as "recent", and
// the GROQ patterns for the document search.
// =============================================================================

export type PaletteSection =
  'Open now' | 'Recent' | 'Go to' | 'Create' | 'Do' | 'Guides' | 'Documents';

/** Sections in the order they are drawn. */
export const PALETTE_SECTIONS: PaletteSection[] = [
  'Open now',
  'Recent',
  'Go to',
  'Create',
  'Do',
  'Guides',
  'Documents',
];

/** Guides show only once something is typed, and only this many: they are help, not places. */
const MAX_GUIDES = 5;

/** One row. `action` is whatever the component needs to run it (kept opaque here). */
export interface PaletteItem<A = unknown> {
  /** Stable, so a pick can be remembered ("go:structure", "create:page"). */
  id: string;
  section: Exclude<PaletteSection, 'Recent'>;
  label: string;
  /** A short second line (what it is, or the document's type). */
  hint?: string;
  /** Extra words that should find it ("calendar" finds "Who is coming"). */
  keywords?: string;
  action: A;
}

export interface PaletteGroup<A = unknown> {
  title: PaletteSection;
  items: PaletteItem<A>[];
}

/** Lowercase words of a phrase, punctuation dropped. */
export function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

/** True when the letters of `needle` appear in `hay` in order ("pst" in "post"). */
function inOrder(needle: string, hay: string): boolean {
  let i = 0;
  for (const ch of hay) if (ch === needle[i] && ++i === needle.length) return true;
  return false;
}

/**
 * How well `query` matches an item, or null when it does not. Every typed word must
 * be found: at the start of a label word (best), inside the label, in the hint or
 * keywords, or (3+ letters) as letters in order in the label (a typo-tolerant last resort).
 */
export function matchScore(
  item: Pick<PaletteItem, 'label' | 'hint' | 'keywords'>,
  query: string,
): number | null {
  const q = words(query);
  if (q.length === 0) return 0;
  const label = words(item.label);
  const labelText = label.join(' ');
  const other = words(`${item.hint ?? ''} ${item.keywords ?? ''}`).join(' ');
  let score = 0;
  for (const w of q) {
    if (label.some((l) => l.startsWith(w))) score += 4;
    else if (labelText.includes(w)) score += 3;
    else if (other.includes(w)) score += 1.5;
    else if (w.length >= 3 && inOrder(w, labelText.replace(/ /g, ''))) score += 0.5;
    else return null;
  }
  // Typing the start of the whole label ("new pa") beats a scattered match.
  if (labelText.startsWith(q.join(' '))) score += 3;
  return score;
}

/** Remembered picks, newest first, no repeats, at most `max`. */
export function pushRecent(list: string[], id: string, max = 5): string[] {
  return [id, ...list.filter((x) => x !== id)].slice(0, max);
}

/** Reads the stored list defensively (storage can hold anything). */
export function parseRecents(raw: string | null | undefined): string[] {
  try {
    const v: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 8) : [];
  } catch {
    return [];
  }
}

/**
 * The groups to draw. Things to do to the open document ("Open now") always lead. Nothing
 * typed: then remembered picks (as "Recent"), then every
 * other row in its own section. Something typed: matching rows, best first inside each
 * section. Found documents (already filtered by the dataset) close the list.
 */
export function arrangePalette<A>(
  items: PaletteItem<A>[],
  query: string,
  recents: string[],
  docs: PaletteItem<A>[] = [],
): PaletteGroup<A>[] {
  const typed = words(query).length > 0;
  const groups: PaletteGroup<A>[] = [];
  if (!typed) {
    const byId = new Map(items.map((i) => [i.id, i]));
    const recent = recents.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : [])).slice(0, 4);
    const taken = new Set(recent.map((r) => r.id));
    for (const title of PALETTE_SECTIONS) {
      if (title === 'Guides') continue;
      if (title === 'Recent') {
        if (recent.length) groups.push({ title, items: recent });
        continue;
      }
      const rows = items.filter((i) => i.section === title && !taken.has(i.id));
      if (rows.length) groups.push({ title, items: rows });
    }
    return groups;
  }
  for (const title of PALETTE_SECTIONS) {
    if (title === 'Recent' || title === 'Documents') continue;
    const rows = items
      .map((item, order) => ({ item, order, score: matchScore(item, query) }))
      .filter((r) => r.item.section === title && r.score !== null)
      .sort((a, b) => (b.score as number) - (a.score as number) || a.order - b.order)
      .map((r) => r.item);
    if (rows.length)
      groups.push({ title, items: title === 'Guides' ? rows.slice(0, MAX_GUIDES) : rows });
  }
  if (docs.length) groups.push({ title: 'Documents', items: docs });
  return groups;
}

/** Moves the highlighted row by `step`, wrapping at both ends. */
export function moveActive(current: number, step: number, count: number): number {
  if (count <= 0) return 0;
  return (((current + step) % count) + count) % count;
}

/** The patterns for a GROQ `match`: each typed word as a prefix, all of them required. */
export function docMatchPatterns(query: string): string[] {
  return words(query).map((w) => `${w}*`);
}

/** Documents need 2+ typed characters before the dataset is asked. */
export function canSearchDocs(query: string): boolean {
  return query.trim().length >= 2 && docMatchPatterns(query).length > 0;
}

/** One row per document (a draft wins over its published copy), `max` of them. */
export function dedupeDocs<T extends { _id: string }>(rows: T[], max = 8): T[] {
  const seen = new Map<string, T>();
  for (const r of rows) {
    const id = r._id.replace(/^drafts\./, '');
    const have = seen.get(id);
    if (!have || r._id.startsWith('drafts.')) seen.set(id, r);
  }
  return [...seen.values()].slice(0, max);
}

// -----------------------------------------------------------------------------
// "Add a page", "Add an event": the Create rows, in the words a person would say
// -----------------------------------------------------------------------------

/** "a page", "an event". Words in capitals go by their first letter's name ("an FAQ"). */
export function withArticle(noun: string): string {
  const first = noun.trim().split(' ')[0] ?? '';
  const letters = first.length > 1 && first === first.toUpperCase();
  const an = letters ? /^[AEFHILMNORSX]/.test(first) : /^(?!uni|use|eu|one)[aeiou]/i.test(first);
  return `${an ? 'an' : 'a'} ${noun}`;
}

/** One Create row per thing the New menu makes. `one` is what a person calls it ("post"). */
export function createRows<A>(
  kinds: { type: string; one: string; noun: string }[],
  action: (type: string) => A,
): PaletteItem<A>[] {
  return kinds.map((k) => ({
    id: `create:${k.type}`,
    section: 'Create',
    label: `Add ${withArticle(k.one)}`,
    keywords: `new write make post ${k.noun}`,
    action: action(k.type),
  }));
}
