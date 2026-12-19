// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// "Ready to publish": a short checklist for one document (Studio, 2026-12-12)
// =============================================================================
// Pure logic, no Sanity imports, so node --test can run it (studio-ready.test.ts).
// The Studio side lives in src/sanity/interface/ready/: an inspector that lists these
// items with a "Show me" on each, and a badge that says "N to do".
//
// It is a friendly last look, not a gate: it blocks nothing and writes nothing.
// Where a rule exists in the site Checkup (src/lib/studio-checkup.ts) this
// agrees with it: a picture needs a description (same exempt fields), a link to
// another page ends in a slash (CLAUDE.md rule 19, src/lib/href.ts).
//
// Which checks a document gets is WORKED OUT FROM ITS TYPE by deriveReadyRules(): a
// title, a web address, a Google summary, a date, a day to come down. Pictures, links
// and leftover example text are checked on every covered type. A site adds or replaces
// a type's rules in src/sanity/studioInterface.config.ts (ready.rules).
// =============================================================================

import { withTrailingSlash } from './href.ts';

/** A Sanity field path: field names, `{_key}` for a list item, a number for an unkeyed one. */
export type ReadyPath = Array<string | { _key: string } | number>;

export interface ReadyItem {
  id: string;
  /** What to do, or what is fine, in one short line. */
  title: string;
  /** One plain sentence of help. */
  detail: string;
  done: boolean;
  /** Where "Show me" opens. Absent for an item with no single field. */
  path?: ReadyPath;
}

type Doc = Record<string, unknown>;

/** One check on one field. */
export interface ReadyRule {
  field: string;
  /**
   * filled  any value will do (text, a date, a reference, a list with something in it)
   * slug    the web address has been made
   * google  a summary for Google: there, and not too long. `fallback` names the field
   *         the site uses when this one is empty.
   */
  kind: 'filled' | 'slug' | 'google';
  /** The field's name in a sentence: "the post title". Default: "this". */
  what?: string;
  /** The line when it is missing. Default: "Add <what>". */
  todo?: string;
  /** One sentence of help while it is missing. */
  detail?: string;
  /** The line when it is fine. Default: "<What> is filled in". */
  ok?: string;
  fallback?: string;
  /** Skip this check when this yes/no field is on (a page hidden from search). */
  unless?: string;
}

/** Google cuts a description off at about this many characters (the Studio's own warning says the same). */
export const GOOGLE_SUMMARY_MAX = 160;

/** Image fields that never need words (the Checkup's list, kit.config.ts). */
/** Fields whose picture needs no description. A site's own list is set below. */
export const ALT_EXEMPT_FIELDS: readonly string[] = ['logo', 'favicon', 'icon', 'logoImage'];
let altExempt = new Set(ALT_EXEMPT_FIELDS);
/** The Checkup's `altExemptFields`, handed on by genericRules() so a site lists them once. */
export function setAltExempt(fields: readonly string[] = ALT_EXEMPT_FIELDS): void {
  altExempt = new Set(fields);
}

/** Leftover template text: "[Placeholder: ...]", "[To confirm: ...]", "[Your name: ...]". */
export const PLACEHOLDER_PATTERN =
  /\[\s*(placeholder|todo|to confirm|confirm|your [a-z ]+)\s*[:\]]/i;

/** A site's own pattern, set once from its config (ready.placeholder). */
let ownPattern: RegExp | undefined;
export function setPlaceholder(pattern: RegExp | undefined): void {
  ownPattern = pattern;
}

const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const slugOf = (v: unknown): string =>
  v && typeof v === 'object' ? text((v as { current?: unknown }).current) : '';

// -----------------------------------------------------------------------------
// Walking a document with real Sanity paths
// -----------------------------------------------------------------------------

/**
 * Visit every plain object with its Sanity path. Inside a Portable Text block the
 * path stays at the block itself (a span or a link mark cannot be opened on its
 * own), so "Show me" lands on the paragraph.
 */
function walkPaths(
  value: unknown,
  visit: (obj: Doc, path: ReadyPath, inBlock: boolean) => void,
  path: ReadyPath = [],
  inBlock = false,
): void {
  if (Array.isArray(value)) {
    value.forEach((v, i) => {
      const key =
        v && typeof v === 'object' && typeof (v as { _key?: unknown })._key === 'string'
          ? { _key: (v as { _key: string })._key }
          : i;
      walkPaths(v, visit, inBlock ? path : [...path, key], inBlock);
    });
    return;
  }
  if (value && typeof value === 'object') {
    const obj = value as Doc;
    visit(obj, path, inBlock || obj._type === 'block');
    const nowInBlock = inBlock || obj._type === 'block';
    for (const [k, v] of Object.entries(obj)) {
      if (k.startsWith('_')) continue;
      walkPaths(v, visit, nowInBlock ? path : [...path, k], nowInBlock);
    }
  }
}

/** The first string anywhere in the document that matches, with where it is. */
function firstMatchingString(doc: Doc, pattern: RegExp): { path: ReadyPath; count: number } | null {
  let first: ReadyPath | null = null;
  let count = 0;
  walkPaths(doc, (obj, path, inBlock) => {
    for (const [k, v] of Object.entries(obj)) {
      if (k.startsWith('_') || typeof v !== 'string') continue;
      if (!pattern.test(v)) continue;
      count += 1;
      // Inside a Portable Text block the path already is the block's.
      if (!first) first = inBlock ? path : [...path, k];
    }
  });
  return first ? { path: first, count } : null;
}

// -----------------------------------------------------------------------------
// The individual checks
// -----------------------------------------------------------------------------

function pictures(doc: Doc): ReadyItem {
  const missing: ReadyPath[] = [];
  walkPaths(doc, (obj, path) => {
    const asset = obj.asset as { _ref?: unknown } | undefined;
    if (typeof asset?._ref !== 'string' || !asset._ref.startsWith('image-')) return;
    const fieldName = [...path].reverse().find((s) => typeof s === 'string') as string | undefined;
    if (fieldName && altExempt.has(fieldName)) return;
    if (text(obj.alt)) return;
    missing.push([...path, 'alt']);
  });
  return {
    id: 'pictures',
    title: missing.length
      ? `${missing.length === 1 ? 'A picture needs' : `${missing.length} pictures need`} a description`
      : 'Every picture has a description',
    detail: missing.length
      ? 'Say in a few words what each picture shows. It is read aloud to people who cannot see it, and Google reads it too.'
      : 'Each picture says what it shows.',
    done: missing.length === 0,
    ...(missing.length ? { path: missing[0] } : {}),
  };
}

function placeholders(doc: Doc): ReadyItem {
  const hit =
    firstMatchingString(doc, PLACEHOLDER_PATTERN) ??
    (ownPattern ? firstMatchingString(doc, ownPattern) : null);
  return {
    id: 'placeholders',
    title: hit
      ? hit.count === 1
        ? 'Some example text is still here'
        : `Example text is still here in ${hit.count} places`
      : 'No example text left over',
    detail: hit
      ? 'Replace anything in square brackets, like [Placeholder: ...], with the real words, or take it out.'
      : 'Nothing in square brackets is waiting to be filled in.',
    done: !hit,
    ...(hit ? { path: hit.path } : {}),
  };
}

/** Is this link written the way the website wants it? */
export function linkIsFine(raw: string): boolean {
  const v = raw.trim();
  if (!v) return true;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(v)) return true;
  if (v.startsWith('#')) return true;
  // A token such as {booking} is filled in at build time.
  if (/^\{[a-z]+\}$/i.test(v)) return true;
  // Another page on this website: a path that ends in a slash (rule 17).
  if (v.startsWith('/') && !v.startsWith('//')) return withTrailingSlash(v) === v;
  return false;
}

function links(doc: Doc): ReadyItem {
  const bad: ReadyPath[] = [];
  walkPaths(doc, (obj, path) => {
    for (const key of ['href', 'externalUrl'] as const) {
      const v = obj[key];
      if (typeof v === 'string' && !linkIsFine(v)) bad.push(path);
    }
  });
  return {
    id: 'links',
    title: bad.length
      ? `${bad.length === 1 ? 'A link needs' : `${bad.length} links need`} a second look`
      : 'Links look right',
    detail: bad.length
      ? 'A link to another page on this site should be picked from the list or end with a slash, like /about/. A link to somewhere else should be the full address, starting with https://.'
      : 'Every link is a full address or a page on this website.',
    done: bad.length === 0,
    ...(bad.length ? { path: bad[0] } : {}),
  };
}

function googleSummary(text_: string, field: ReadyPath, what: string): ReadyItem {
  const len = text_.length;
  const over = len > GOOGLE_SUMMARY_MAX;
  return {
    id: 'google',
    title: !len
      ? `Add ${what} for Google`
      : over
        ? `Shorten ${what} for Google`
        : `${what[0].toUpperCase()}${what.slice(1)} for Google is set`,
    detail: !len
      ? 'This is the line Google shows under the page name. About 150 to 160 characters reads well.'
      : over
        ? `It is ${len} characters. Google cuts it off after about ${GOOGLE_SUMMARY_MAX}, so the end would be lost.`
        : `${len} characters, which fits.`,
    done: len > 0 && !over,
    path: field,
  };
}

const cap = (s: string) => `${s[0].toUpperCase()}${s.slice(1)}`;

const filled = (v: unknown): boolean =>
  typeof v === 'string'
    ? text(v) !== ''
    : Array.isArray(v)
      ? v.length > 0
      : v !== null && v !== undefined && v !== false;

function ruleItem(rule: ReadyRule, doc: Doc): ReadyItem {
  const what = rule.what ?? 'this';
  if (rule.kind === 'google') {
    const own = text(doc[rule.field]);
    return own || !rule.fallback
      ? googleSummary(own, [rule.field], what)
      : googleSummary(text(doc[rule.fallback]), [rule.fallback], what);
  }
  const slug = rule.kind === 'slug';
  const done = slug ? Boolean(slugOf(doc[rule.field])) : filled(doc[rule.field]);
  return {
    id: slug ? 'slug' : rule.field,
    title: done
      ? (rule.ok ?? (slug ? 'Web address is set' : `${cap(what)} is filled in`))
      : (rule.todo ?? (slug ? 'Make the web address' : `Add ${what}`)),
    detail: done
      ? 'Done.'
      : (rule.detail ??
        (slug
          ? `Press Generate beside "Web address". Without it ${what} has no page of its own.`
          : 'It shows on the website, so it should not be empty.')),
    done,
    path: [rule.field],
  };
}

// -----------------------------------------------------------------------------
// The rules a type gets by itself
// -----------------------------------------------------------------------------

const TITLES = ['title', 'name', 'heading', 'internalTitle', 'question'];
const DATES: [string, string][] = [
  ['start', 'the date and time'],
  ['date', 'the date'],
  ['publishedAt', 'the date'],
];

/**
 * A type's checks from its field names, or [] for one that needs none: only documents with
 * a page of their own (a web address) and notices with an on/off switch are covered.
 * `one` is what a person calls it ("post").
 */
export function deriveReadyRules(fields: readonly string[], one: string): ReadyRule[] {
  const has = (f: string) => fields.includes(f);
  const notice = has('enabled') && has('endDate');
  if (!has('slug') && !notice) return [];
  const rules: ReadyRule[] = [];
  const title = TITLES.find(has);
  if (title)
    rules.push({
      field: title,
      kind: 'filled',
      what: `the ${one} ${title === 'internalTitle' ? 'name' : title}`,
      detail: 'It shows at the top and in the lists, so it cannot be empty.',
    });
  if (has('slug')) rules.push({ field: 'slug', kind: 'slug', what: `the ${one}` });
  if (has('message'))
    rules.push({
      field: 'message',
      kind: 'filled',
      what: 'the message',
      detail: 'This is the line people see.',
    });
  if (has('slug')) {
    const date = DATES.find(([f]) => has(f));
    if (date)
      rules.push({
        field: date[0],
        kind: 'filled',
        what: date[1],
        detail: 'The list on the website is in date order, so this one needs it.',
      });
    const summary = ['excerpt', 'summary'].find(has);
    if (has('seoDescription'))
      rules.push({
        field: 'seoDescription',
        kind: 'google',
        what: 'the summary',
        fallback: summary,
        unless: 'hideFromSearch',
      });
    else if (summary) rules.push({ field: summary, kind: 'google', what: 'the summary' });
  }
  if (notice)
    rules.push({
      field: 'endDate',
      kind: 'filled',
      todo: 'Pick a day for it to come down',
      ok: 'It has a day to come down',
      detail:
        'Without one it stays up until someone switches it off, and an old notice makes a site feel forgotten.',
    });
  return rules;
}

// -----------------------------------------------------------------------------
// The checklist for a document
// -----------------------------------------------------------------------------

/** The checklist for one document under its type's rules, or [] when the type has none. */
export function readyItems(rules: readonly ReadyRule[], doc: Doc | null | undefined): ReadyItem[] {
  if (!doc || rules.length === 0) return [];
  return [
    ...rules.filter((r) => !r.unless || doc[r.unless] !== true).map((r) => ruleItem(r, doc)),
    pictures(doc),
    placeholders(doc),
    links(doc),
  ];
}

/** How many items still need doing. */
export const openCount = (items: readonly ReadyItem[]): number =>
  items.filter((i) => !i.done).length;

/** "3 to do", or null when all is well. */
export function toDoWords(items: readonly ReadyItem[]): string | null {
  const n = openCount(items);
  return n ? `${n} to do` : null;
}

/** Has anyone typed anything yet? A brand-new empty draft is left alone. */
export function hasStarted(doc: Doc | null | undefined): boolean {
  return !!doc && Object.keys(doc).some((k) => !k.startsWith('_'));
}
