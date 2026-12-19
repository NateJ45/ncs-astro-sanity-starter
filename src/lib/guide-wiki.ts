// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// The Site Guide's pure rules: the block format, search, contents, reading time
// (PORTS.md card 242)
// =============================================================================
// A guide is data (src/sanity/guides/*.ts). Everything about one that needs no
// React or Sanity lives here so it can be tested:
//   KitGuideBlock    every block a guide can hold, old kinds included;
//   blockTexts()     every string a block draws, and guideTexts() every string on the page,
//                    for search, tests and reading time;
//   searchGuides()   every word of every guide, with the line that matched;
//   guideContents()  the "On this page" list;
//   readMinutes(), checkedOn(), guideTree(), neighbours(), relatedGuides(), knownFixes().
// The screens are in src/sanity/kit/guide/. How to write one: docs/agent/studio-guides.md.
// =============================================================================

import { findGuide, inlineParts, type GuideShotBlock } from './studio-look.ts';
import { headingSlug, type StudioTarget } from './studio-kit.ts';

/** One numbered step: what to do and, if it helps, what the person will see once it is done. */
export type GuideStep = string | { text: string; see?: string };

/** Where "Take me there" goes: a place in the Studio, or an outside website in a new tab. */
export type GuidePlace = StudioTarget | { url: string };

/** Every block a guide can hold. The kinds from card 41 on still draw as they are written. */
export type KitGuideBlock =
  /** A heading. It gets a link of its own and a line in "On this page". */
  | { kind: 'h'; text: string }
  | { kind: 'p'; text: string }
  /** Numbered steps. `across` is read and ignored: steps always run down the page now. */
  | { kind: 'steps'; items: GuideStep[]; across?: boolean }
  | { kind: 'bullets'; items: string[] }
  /** Boxes to tick. The ticks are kept in that person's browser. */
  | { kind: 'checklist'; items: string[] }
  /** Where a job is, with a "Take me there" link. */
  | { kind: 'path'; items: string[]; link?: GuidePlace }
  | {
      kind: 'callout';
      tone?:
        | 'primary'
        | 'positive'
        | 'caution'
        | 'critical'
        | 'default'
        | 'note'
        | 'tip'
        | 'careful'
        | 'why';
      title?: string;
      text: string;
    }
  /**
   * A line that opens to show more: "if this happens". `fix` also lists its title under
   * "Something's wrong?" on the guides home, so write the title as the problem.
   */
  | { kind: 'fold'; title: string; body: KitGuideBlock[]; fix?: boolean }
  /** A small table. Keep it to three or four columns. */
  | { kind: 'table'; head: string[]; rows: string[][] }
  /** Guides by title or slug. Drawn as "Related guides" at the foot, wherever it is written. */
  | { kind: 'seealso'; items: string[] }
  | ({ kind: 'shot' } & GuideShotBlock)
  | { kind: 'quote'; text: string; cite?: string }
  /** Words to paste somewhere else, with a Copy button. Drawn exactly as written. */
  | { kind: 'copy'; text: string; label?: string }
  /** Retired (card 242): clips are gone. An old block still loads and draws nothing. */
  | { kind: 'video'; key?: string; caption?: string };

/** What this file needs of a guide; the kit's KitGuide fits. */
export interface WikiGuide {
  slug: string;
  category: string;
  title: string;
  lead: string;
  body: unknown[];
  checked?: string;
  /** A heading inside the section, for a section too long to read as one list. */
  group?: string;
  /** Slugs this guide used to have, or of guides joined into it. Their links open this one. */
  was?: string[];
  /** How long the job takes, in plain words: "About 5 minutes". */
  takes?: string;
  /** What it costs, when money could come into it: "Free". */
  cost?: string;
  /** Things to have ready before starting. Drawn as boxes to tick. */
  ready?: string[];
}

export const blocksOf = (g: Pick<WikiGuide, 'body'>): KitGuideBlock[] =>
  (Array.isArray(g.body) ? g.body : []) as KitGuideBlock[];

/** Guide text with its marks taken off, as it reads on the page. */
export const plainText = (text: string): string =>
  inlineParts(text)
    .map((p) => p.text)
    .join('');

type GuideWords = Pick<WikiGuide, 'lead' | 'body' | 'takes' | 'cost' | 'ready'>;

export const stepText = (s: GuideStep): string => (typeof s === 'string' ? s : s.text);
export const stepSee = (s: GuideStep): string => (typeof s === 'string' ? '' : (s.see ?? ''));

/** Every string a block draws, marks and all, in reading order. */
export function blockTexts(b: KitGuideBlock): string[] {
  switch (b.kind) {
    case 'h':
    case 'p':
      return [b.text];
    case 'steps':
      return b.items.flatMap((s) => [stepText(s), stepSee(s)]).filter(Boolean);
    case 'bullets':
    case 'checklist':
    case 'path':
    case 'seealso':
      return b.items;
    case 'callout':
      return [b.title ?? '', b.text].filter(Boolean);
    case 'fold':
      return [b.title, ...b.body.flatMap(blockTexts)];
    case 'table':
      return [...b.head, ...b.rows.flat()];
    case 'quote':
      return [b.text, b.cite ?? ''].filter(Boolean);
    case 'copy':
      return [b.label ?? '', b.text].filter(Boolean);
    case 'shot':
      return b.caption ? [b.caption] : [];
    default:
      return [];
  }
}

/** Every string on a guide's page under its title, marks and all. */
export const guideTexts = (g: GuideWords): string[] => [
  g.lead,
  ...[g.takes, g.cost].filter((t): t is string => Boolean(t)),
  ...(g.ready ?? []),
  ...blocksOf(g).flatMap(blockTexts),
];

// -----------------------------------------------------------------------------
// One page
// -----------------------------------------------------------------------------

/** The page's headings, for "On this page". */
export function guideContents(g: Pick<WikiGuide, 'body'>): { text: string; slug: string }[] {
  return blocksOf(g).flatMap((b) =>
    b.kind === 'h' ? [{ text: plainText(b.text), slug: headingSlug(b.text) }] : [],
  );
}

/**
 * Does `section` (a heading's text, or the end of its address) mean this heading or fold-out?
 * A field's "How to" hands over the text; a link in the address bar hands over the slug.
 */
export const isSection = (section: string | undefined, heading: string): boolean =>
  Boolean(section) &&
  (section!.trim() === heading.trim() || headingSlug(section!) === headingSlug(heading));

const words = (text: string): string[] => text.split(/\s+/).filter(Boolean);

/** Whole minutes to read, at an unhurried 200 words a minute. Never less than one. */
export function readMinutes(g: GuideWords): number {
  const count = guideTexts(g).reduce((n, t) => n + words(t).length, 0);
  return Math.max(1, Math.round(count / 200));
}

/** "2026-12-19" as "December 19, 2026", or null for anything that is not a date. */
export function checkedOn(date: string | undefined): string | null {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const d = new Date(`${date}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

// -----------------------------------------------------------------------------
// The whole set
// -----------------------------------------------------------------------------

/**
 * The sections in the site's order, each with its guides. Empty ones are left out. `parts` is the
 * same guides split by `group`: the ones with no group first, then each group where it first appears.
 */
export function guideTree<G extends WikiGuide>(
  guides: G[],
  categories: readonly string[],
): { title: string; guides: G[]; parts: { title?: string; guides: G[] }[] }[] {
  return categories
    .map((title) => {
      const parts = guideParts(guides.filter((g) => g.category === title));
      return { title, parts, guides: parts.flatMap((p) => p.guides) };
    })
    .filter((s) => s.guides.length > 0);
}

/** Guides of one section, split by their `group`. */
export function guideParts<G extends WikiGuide>(guides: G[]): { title?: string; guides: G[] }[] {
  const titles = [...new Set(guides.map((g) => g.group))].filter(Boolean);
  return [undefined, ...titles]
    .map((title) => ({ title, guides: guides.filter((g) => (g.group || undefined) === title) }))
    .filter((p) => p.guides.length > 0);
}

/** The guide before and after, in the order the contents list them. */
export function neighbours<G extends WikiGuide>(
  guides: G[],
  categories: readonly string[],
  slug: string,
): { previous?: G; next?: G } {
  const flat = guideTree(guides, categories).flatMap((s) => s.guides);
  const i = flat.findIndex((g) => g.slug === slug);
  return i < 0 ? {} : { previous: flat[i - 1], next: flat[i + 1] };
}

/** The guides a page's "seealso" blocks name, once each, without the page itself. */
export function relatedGuides<G extends WikiGuide>(guide: G, guides: G[]): G[] {
  const found = blocksOf(guide)
    .flatMap((b) => (b.kind === 'seealso' ? b.items : []))
    .map((ref) => findGuide(guides, ref))
    .filter((g): g is G => Boolean(g) && g!.slug !== guide.slug);
  return [...new Set(found)];
}

/** Every fold-out marked `fix`, for "Something's wrong?". */
export function knownFixes<G extends WikiGuide>(guides: G[]): { guide: G; problem: string }[] {
  return guides.flatMap((guide) =>
    blocksOf(guide).flatMap((b) =>
      b.kind === 'fold' && b.fix ? [{ guide, problem: plainText(b.title) }] : [],
    ),
  );
}

// -----------------------------------------------------------------------------
// Search: every word, with the line it was found in
// -----------------------------------------------------------------------------

export interface GuideHit<G> {
  guide: G;
  /** The heading (or fold-out) the line sits under; undefined for the title and summary. */
  section?: string;
  /** The line, trimmed around the first word that matched. */
  line: string;
  score: number;
}

export const searchWords = (query: string): string[] =>
  query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s'\u2019-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 || /\p{N}/u.test(w));

/** Words people type that say nothing about the job. Dropped when others are left. */
const FILLER = new Set(
  'a an and are can do does for how i in is it my of on or the to what where why with you'.split(
    ' ',
  ),
);

/** Cuts a long line to about `max` letters around where the match starts, on whole words. */
export function aroundMatch(line: string, at: number, max = 130): string {
  if (line.length <= max) return line;
  let from = Math.max(0, Math.min(at - 40, line.length - max));
  if (from > 0) from = line.indexOf(' ', from) + 1;
  let to = Math.min(line.length, from + max);
  if (to < line.length) to = Math.max(line.lastIndexOf(' ', to), at);
  return `${from > 0 ? '\u2026' : ''}${line.slice(from, to).trim()}${to < line.length ? '\u2026' : ''}`;
}

/** How well one line answers: whole words beat word starts, word starts beat middles. */
function lineScore(line: string, terms: string[]): { score: number; at: number; met: number } {
  const low = line.toLowerCase();
  let score = 0;
  let at = -1;
  let met = 0;
  for (const t of terms) {
    const i = low.indexOf(t);
    if (i < 0) continue;
    met += 1;
    const starts = i === 0 || !/[\p{L}\p{N}]/u.test(low[i - 1]);
    const ends = !/[\p{L}\p{N}]/u.test(low[i + t.length] ?? ' ');
    score += starts && ends ? 3 : starts ? 2 : 1;
    if (at < 0 || i < at) at = i;
  }
  return { score, at: Math.max(0, at), met };
}

/**
 * The guides that hold every word typed, best first, each with its best line. A title counts
 * most, then a heading, then the summary, then the text.
 */
export function searchGuides<G extends WikiGuide>(guides: G[], query: string): GuideHit<G>[] {
  const typed = searchWords(query);
  const meant = typed.filter((w) => !FILLER.has(w));
  const terms = meant.length ? meant : typed;
  if (!terms.length) return [];
  const hits: GuideHit<G>[] = [];
  for (const guide of guides) {
    const lines: { text: string; section?: string; weight: number }[] = [
      { text: guide.title, weight: 6 },
      { text: guide.lead, weight: 3 },
      ...[guide.takes, guide.cost, ...(guide.ready ?? [])].flatMap((t) =>
        t ? [{ text: plainText(t), weight: 1 }] : [],
      ),
    ];
    let section: string | undefined;
    for (const b of blocksOf(guide)) {
      if (b.kind === 'seealso') continue; // other guides' titles say nothing about this one
      if (b.kind === 'h') section = plainText(b.text);
      if (b.kind === 'fold') {
        const title = plainText(b.title);
        lines.push({ text: title, section: title, weight: 4 });
        for (const t of b.body.flatMap(blockTexts))
          lines.push({ text: plainText(t), section: title, weight: 1 });
        continue;
      }
      for (const t of blockTexts(b))
        lines.push({ text: plainText(t), section, weight: b.kind === 'h' ? 4 : 1 });
    }
    const all = lines
      .map((l) => l.text)
      .join('\n')
      .toLowerCase();
    if (!terms.every((t) => all.includes(t))) continue;
    let best: { l: (typeof lines)[number]; at: number; rank: number } | undefined;
    let total = 0;
    for (const l of lines) {
      const { score, at, met } = lineScore(l.text, terms);
      if (!met) continue;
      const rank = score * l.weight + (met === terms.length ? 8 : 0);
      total = Math.max(total, rank);
      // The title is on the row already, so show the line under it that answers best.
      if (l.weight === 6) continue;
      if (!best || rank > best.rank) best = { l, at, rank };
    }
    hits.push({
      guide,
      section: best?.l.section,
      line: best ? aroundMatch(best.l.text, best.at) : guide.lead,
      score: total,
    });
  }
  return hits.sort((a, b) => b.score - a.score);
}

/** A line cut where the typed words are, so they can be drawn marked. */
export function markWords(line: string, query: string): { text: string; hit: boolean }[] {
  const terms = searchWords(query).filter((w) => !FILLER.has(w));
  if (!terms.length) return [{ text: line, hit: false }];
  const any = new RegExp(
    `(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
    'gi',
  );
  return line
    .split(any)
    .filter((t) => t !== '')
    .map((text) => ({ text, hit: terms.includes(text.toLowerCase()) }));
}

// -----------------------------------------------------------------------------
// Links inside a sentence: [the words](guide:slug#Heading)
// -----------------------------------------------------------------------------

export type GuideLink =
  { to: 'guide'; slug: string; section?: string } | { to: 'web'; href: string };

/** Reads a link's target. Anything but a guide or an https address is null (drawn as plain words). */
export function parseGuideLink(href: string): GuideLink | null {
  const m = /^guide:([a-z0-9-]+)(?:#(.+))?$/.exec(href.trim());
  if (m) return { to: 'guide', slug: m[1], ...(m[2] ? { section: m[2].trim() } : {}) };
  return /^https:\/\/[^\s]+$/.test(href) ? { to: 'web', href } : null;
}

/** Every link written in a guide, for the test that checks they lead somewhere. */
export const guideLinks = (g: GuideWords): string[] =>
  guideTexts(g).flatMap((t) => inlineParts(t).flatMap((p) => (p.kind === 'link' ? [p.href] : [])));

// -----------------------------------------------------------------------------
// Checklists: ticks kept in the browser
// -----------------------------------------------------------------------------

/** One key per guide. The value is the text of each ticked line, so a reworded line starts unticked. */
export const ticksKey = (slug: string): string => `ncs-guide-ticks:${slug}`;

export function readTicks(raw: string | null | undefined): string[] {
  try {
    const v: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
