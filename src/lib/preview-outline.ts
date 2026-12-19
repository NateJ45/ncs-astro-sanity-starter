// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// The live preview's page outline: the pure parts
// =============================================================================
// The outline beside the live preview (src/sanity/interface/preview/PageOutline.tsx) lists
// the open page's sections and lets the editor open, move, copy, remove and add
// them. Everything it decides lives here, with no React and no Sanity client, so
// `node --test` covers it (preview-outline.test.ts):
//
//   outlineRows      the rows: key, type, plain name, heading, place
//   moveToSlot       the patches that move a section to a gap in the list
//   moveBy           Move up / Move down, built on moveToSlot
//   insertAtSlot     the patches that put new sections into a gap
//   removeSection    the patch that takes one out
//   setSectionHidden the patch that hides a section from visitors, or shows it again
//   duplicateSection a copy just below, with fresh keys at every depth
//   dropSlot         which gap a drag is over, from the row and the pointer
//   activeSectionKey which section the open editor is on (from the path param)
//
// THE PATCHES are Sanity's mutation form ({ insert }, { unset }, { setIfMissing }),
// the same shape the Studio's own array input sends for a move: take the item out,
// put it back next to a neighbour, both keyed by `_key`, never by index, so a move
// still lands in the right place if someone else changed the list meanwhile. The
// caller hands them to the document's own patch operation (useDocumentOperation),
// which writes the draft (making it from the published copy if there is none).
// =============================================================================

import { freshKeys, randomKey } from './authoring.ts';

/** A section as stored in a page's list. */
export type OutlineSection = { _key?: string; _type?: string } & Record<string, unknown>;

/** One row of the outline. */
export interface OutlineRow {
  key: string;
  type: string;
  /** The plain name of the kind of section ("Opening banner"). */
  name: string;
  /** Its own heading, or '' when it has none yet. */
  headline: string;
  /** Its place in the list, from 0. */
  index: number;
  /** Present (true) only when the section is hidden from visitors; absent means shown. */
  hidden?: true;
}

/** A Sanity mutation patch, the subset the outline sends. */
export type OutlinePatch =
  | { insert: { before: string; items: OutlineSection[] } }
  | { insert: { after: string; items: OutlineSection[] } }
  | { unset: string[] }
  | { set: Record<string, unknown> }
  | { setIfMissing: Record<string, unknown[]> };

/** A section's path in the patch language: `pageBuilder[_key=="abc"]`. */
export const itemPath = (field: string, key: string): string => `${field}[_key=="${key}"]`;

const asList = (value: unknown): OutlineSection[] =>
  Array.isArray(value)
    ? value.filter((s): s is OutlineSection => Boolean(s) && typeof s === 'object')
    : [];

/**
 * The outline's rows. Sections without a `_key` are skipped: nothing can point at
 * them (the Studio flags them as "missing keys" in the form).
 */
export function outlineRows(
  sections: unknown,
  nameFor: (type: string) => string,
  headlineFor: (section: OutlineSection) => string,
): OutlineRow[] {
  const rows: OutlineRow[] = [];
  asList(sections).forEach((s, index) => {
    if (typeof s._key !== 'string' || !s._key) return;
    const type = typeof s._type === 'string' ? s._type : '';
    rows.push({
      key: s._key,
      type,
      name: nameFor(type),
      headline: headlineFor(s),
      index,
      ...(s.hidden === true ? { hidden: true as const } : {}),
    });
  });
  return rows;
}

/**
 * Move one section into a gap. Gaps are numbered like the "+" lines: 0 is above
 * the first section, N (the number of sections) below the last. Returns null when
 * the move changes nothing (the gap right above or right below the section
 * itself) or the section is not in the list.
 */
export function moveToSlot(
  field: string,
  sections: unknown,
  key: string,
  slot: number,
): OutlinePatch[] | null {
  const list = asList(sections);
  const n = list.length;
  const from = list.findIndex((s) => s._key === key);
  if (from < 0 || !Number.isFinite(slot)) return null;
  const at = Math.max(0, Math.min(Math.trunc(slot), n));
  if (at === from || at === from + 1) return null;
  const item = list[from];
  // The neighbour it lands next to: the section now in that gap's lower edge, or
  // the last section when the gap is the end of the list. Never the item itself.
  const neighbour = at < n ? list[at]._key : list[n - 1]._key;
  if (typeof neighbour !== 'string' || !neighbour) return null;
  const insert: OutlinePatch =
    at < n
      ? { insert: { before: itemPath(field, neighbour), items: [item] } }
      : { insert: { after: itemPath(field, neighbour), items: [item] } };
  return [{ unset: [itemPath(field, key)] }, insert];
}

/** Move up (-1) or down (+1) by one place. Null at the top or bottom. */
export function moveBy(
  field: string,
  sections: unknown,
  key: string,
  delta: -1 | 1,
): OutlinePatch[] | null {
  const list = asList(sections);
  const from = list.findIndex((s) => s._key === key);
  if (from < 0) return null;
  // Up: the gap above the one before. Down: the gap below the one after.
  const slot = delta < 0 ? from - 1 : from + 2;
  if (slot < 0 || slot > list.length) return null;
  return moveToSlot(field, list, key, slot);
}

/** Put new sections into a gap (0 = the top, N = the end). An empty list is made first. */
export function insertAtSlot(
  field: string,
  sections: unknown,
  slot: number,
  items: OutlineSection[],
): OutlinePatch[] {
  const list = asList(sections);
  const n = list.length;
  if (items.length === 0) return [];
  if (n === 0) {
    return [{ setIfMissing: { [field]: [] } }, { insert: { after: `${field}[-1]`, items } }];
  }
  const at = Math.max(0, Math.min(Math.trunc(Number.isFinite(slot) ? slot : n), n));
  const before = at < n ? list[at]._key : undefined;
  if (before) return [{ insert: { before: itemPath(field, before), items } }];
  const last = list[n - 1]._key;
  if (last) return [{ insert: { after: itemPath(field, last), items } }];
  return [{ insert: { after: `${field}[-1]`, items } }];
}

/** Take one section out. */
export function removeSection(field: string, key: string): OutlinePatch[] {
  return [{ unset: [itemPath(field, key)] }];
}

/**
 * Hide a section from visitors, or show it again ("Hide this section", 2026-12-12). Hiding sets
 * `hidden` to true on that item; showing UNSETS it, so a section that was never hidden never
 * gains a stored `false`. Keyed by `_key`, like every other patch here.
 */
export function setSectionHidden(field: string, key: string, hidden: boolean): OutlinePatch[] {
  const path = `${itemPath(field, key)}.hidden`;
  return hidden ? [{ set: { [path]: true } }] : [{ unset: [path] }];
}

/**
 * A copy of a section just below it: a deep copy with a fresh `_key` on the copy
 * and on every keyed item inside it (cards, buttons, rich text blocks), as the
 * Studio's own Duplicate does. Returns the new key too, so the caller can open it.
 */
export function duplicateSection(
  field: string,
  sections: unknown,
  key: string,
  makeKey: () => string = randomKey,
): { patches: OutlinePatch[]; key: string } | null {
  const list = asList(sections);
  const item = list.find((s) => s._key === key);
  if (!item) return null;
  const copy = freshKeys(item, makeKey);
  const newKey = copy._key as string;
  return { patches: [{ insert: { after: itemPath(field, key), items: [copy] } }], key: newKey };
}

/**
 * The gap a drag is over: the row's index, plus one when the pointer is in the
 * lower half of that row. `offsetY` is the pointer's distance from the row's top.
 */
export function dropSlot(rowIndex: number, offsetY: number, rowHeight: number): number {
  if (!Number.isFinite(rowIndex) || rowIndex < 0) return 0;
  return rowHeight > 0 && offsetY > rowHeight / 2 ? rowIndex + 1 : rowIndex;
}

/**
 * Which section the open editor is on, from Presentation's `path` param
 * (`pageBuilder[_key=="abc"].heading` or the same with a dot form). Only a
 * section of `field` counts; undefined otherwise.
 */
export function activeSectionKey(path: string | undefined, field: string): string | undefined {
  if (!path) return undefined;
  const escaped = field.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`^${escaped}\\[_key\\s*==\\s*["']([^"']+)["']\\]`).exec(path);
  return m?.[1];
}

/** The outline's heading line under the page name: "9 sections". */
export function sectionCountLabel(count: number): string {
  if (count === 0) return 'No sections yet';
  return count === 1 ? '1 section' : `${count} sections`;
}

/** Which panel the left side shows: this page's sections, or the list of pages. */
export type NavigatorTab = 'page' | 'pages';

/**
 * The panel to show. A stored choice wins; with none, the outline when the page
 * in view is built from sections, otherwise the page list.
 */
export function navigatorTab(stored: string | null | undefined, hasOutline: boolean): NavigatorTab {
  if (stored === 'page' || stored === 'pages') return stored;
  return hasOutline ? 'page' : 'pages';
}

/** A fixed page's name from its document type: "homePage" is "Home", "faqPage" is "FAQ". */
export function pageLabel(type: string): string {
  const bare = type.replace(/Page$/, '');
  if (bare === 'notFound') return '404 page';
  if (bare.length <= 3) return bare.toUpperCase();
  const words = bare.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
