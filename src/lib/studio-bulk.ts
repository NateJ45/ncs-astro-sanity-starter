// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// Bulk select in the collection tables: the rules
// =============================================================================
// Which rows are ticked, what the header checkbox shows, and which actions apply to a
// selection. No React and no Sanity client, so bare-Node tests (studio-bulk.test.ts) check
// every rule. The drawing is src/sanity/interface/collections/CollectionTableView.tsx; the writes
// (Publish, Move to Trash) are src/sanity/interface/collections/bulkActions.ts.
//
// Rules in plain words:
// - Only rows on screen can stay ticked. Change the tab or the search and the ticks on rows that
//   disappeared are dropped, so a button never acts on something the person cannot see.
// - Publish applies to rows with a draft that is not waiting on its own schedule: Draft or
//   Changes. A Scheduled row publishes itself at its time, and a Live row has nothing to publish.
// - Move to Trash applies to types listed in kit.config.ts trashTypes, the same list the
//   kit's "Move to Trash" document action uses.
// =============================================================================

import type { CollectionRow } from './studio-collections.ts';

export type HeaderCheck = 'none' | 'some' | 'all';

/** Tick or untick one row. Returns a new set. */
export function toggleId(selected: ReadonlySet<string>, id: string): Set<string> {
  const next = new Set(selected);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

/** What the header checkbox shows for the rows on screen. */
export function headerCheck(
  visibleIds: readonly string[],
  selected: ReadonlySet<string>,
): HeaderCheck {
  if (visibleIds.length === 0) return 'none';
  const n = visibleIds.filter((id) => selected.has(id)).length;
  return n === 0 ? 'none' : n === visibleIds.length ? 'all' : 'some';
}

/** Clicking the header: everything on screen, or (when all are already ticked) nothing. */
export function toggleAll(
  visibleIds: readonly string[],
  selected: ReadonlySet<string>,
): Set<string> {
  return headerCheck(visibleIds, selected) === 'all' ? new Set() : new Set(visibleIds);
}

/** Drop ticks on rows that are no longer on screen. Returns the same set when nothing changed. */
export function pruneSelection(
  selected: ReadonlySet<string>,
  visibleIds: readonly string[],
): ReadonlySet<string> {
  if (selected.size === 0) return selected;
  const visible = new Set(visibleIds);
  const kept = [...selected].filter((id) => visible.has(id));
  return kept.length === selected.size ? selected : new Set(kept);
}

/** The ticked rows, in the order they are on screen. */
export function selectedRows(rows: readonly CollectionRow[], selected: ReadonlySet<string>) {
  return rows.filter((r) => selected.has(r.id));
}

/** Rows Publish can act on: a draft, or published with changes waiting. */
export function publishable(rows: readonly CollectionRow[]): CollectionRow[] {
  return rows.filter((r) => r.state === 'draft' || r.state === 'changes');
}

/** Can this type go to the Trash from the table? (kit.config.ts trashTypes.) */
export function canTrashType(type: string, trashTypes: Record<string, string>): boolean {
  return Object.prototype.hasOwnProperty.call(trashTypes, type);
}

export interface BulkChoices {
  /** How many ticked rows Publish would publish (0 hides the button). */
  publish: number;
  /** How many ticked rows Move to Trash would move (0 hides the button). */
  trash: number;
}

export function bulkChoices(
  rows: readonly CollectionRow[],
  type: string,
  trashTypes: Record<string, string>,
): BulkChoices {
  return {
    publish: publishable(rows).length,
    trash: canTrashType(type, trashTypes) ? rows.length : 0,
  };
}

/** "3 posts", "1 post". `plural` is the collection's noun ("posts"). */
export function countNoun(n: number, plural: string): string {
  // "series" and "people" have no separate singular to strip an s from.
  const one = /(series|people)$/.test(plural)
    ? plural
    : /ies$/.test(plural)
      ? plural.replace(/ies$/, 'y')
      : plural.replace(/s$/, '');
  return `${n} ${n === 1 ? one : plural}`;
}

/** "3 selected". */
export function selectedText(n: number): string {
  return `${n} selected`;
}

/** The toast title after an action: "3 posts published", "1 post moved to Trash". */
export function doneText(n: number, plural: string, verb: 'published' | 'moved to Trash'): string {
  return `${countNoun(n, plural)} ${verb}`;
}

/** The words in the confirm dialog before several things go to the Trash. */
export function trashConfirmText(n: number, plural: string): string {
  return `Move ${countNoun(n, plural)} to Trash? They come off the website, and you can bring them back from Trash if you change your mind.`;
}

/** Whether Move to Trash needs a "are you sure" first (more than one item). */
export function needsTrashConfirm(n: number): boolean {
  return n > 1;
}

// --- Checks before a bulk Publish -------------------------------------------------------------
// Sanity's own Publish button refuses a document with validation errors. Bulk Publish runs the
// same validation (src/sanity/interface/collections/bulkActions.ts validateMany) and holds those back.

/** The shape of a Sanity validation marker that these rules read. */
export interface CheckMarker {
  level: 'error' | 'warning' | 'info';
  message: string;
}

/** The first error that blocks publishing, or null when there is none (warnings never block). */
export function blockingError(markers: readonly CheckMarker[]): string | null {
  const err = markers.find((m) => m.level === 'error');
  return err ? err.message : null;
}

/** The toast line naming what was held back, e.g. `"Spring" needs fixing first: Required`. */
export function heldBackText(held: readonly { title: string; message: string }[]): string {
  if (held.length === 0) return '';
  const first = held[0]!;
  const name = first.title ? `"${first.title}"` : 'One of them';
  const more = held.length > 1 ? ` (and ${held.length - 1} more)` : '';
  return `${name}${more} needs fixing first: ${first.message}. Open it to see what is missing.`;
}

// --- The "..." menu at the end of a row -------------------------------------------------------
// One row's quick actions. Which items show is decided here, so a test can check
// every case; CollectionTableView.tsx draws them and CollectionPane.tsx does the work (Publish
// and Move to Trash are the same handlers the bulk bar uses, called with one id).

export type RowMenuAction = 'open' | 'view' | 'publish' | 'trash';

export interface RowMenuItem {
  action: RowMenuAction;
  label: string;
  /** A divider is drawn above this item. */
  dividerBefore?: boolean;
  /** Drawn in the critical (red) tone. */
  critical?: boolean;
}

/** The states where a published copy is on the website right now. */
const ON_THE_WEBSITE: ReadonlySet<CollectionRow['state']> = new Set([
  'live',
  'changes',
  'archivedPending',
]);

/** Is this row on the website, with an address a visitor can open? */
export function isViewable(row: Pick<CollectionRow, 'state' | 'address'>): boolean {
  return Boolean(row.address) && ON_THE_WEBSITE.has(row.state);
}

/** "https://example.com" + "/posts/spring/", whatever slashes either side has. */
export function liveHref(siteUrl: string, address: string): string {
  return `${siteUrl.replace(/\/+$/, '')}/${address.replace(/^\/+/, '')}`;
}

/**
 * The items in a row's "..." menu, in order, each only when it applies:
 * Open; View on the website (live and has an address, and the page knows the site's address);
 * Publish (a draft or changes waiting, and the person may publish); then, under a divider,
 * Move to Trash (this type may go to the Trash). Pages have no Trash here, the same as the bulk
 * bar: they are archived from the open page.
 */
export function rowMenuItems(
  row: Pick<CollectionRow, 'state' | 'address'>,
  o: { canPublish: boolean; canTrash: boolean; canView: boolean },
): RowMenuItem[] {
  const items: RowMenuItem[] = [{ action: 'open', label: 'Open' }];
  if (o.canView && isViewable(row)) items.push({ action: 'view', label: 'View on the website' });
  if (o.canPublish && (row.state === 'draft' || row.state === 'changes')) {
    items.push({ action: 'publish', label: 'Publish' });
  }
  if (o.canTrash) {
    items.push({ action: 'trash', label: 'Move to Trash', dividerBefore: true, critical: true });
  }
  return items;
}
