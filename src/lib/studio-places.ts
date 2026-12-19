// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// The lists the side menu, the palette, the overview and the New menu offer
// =============================================================================
// Pure rules over the desk model (studio-desk-nav.ts), so one change to the site's
// structure.ts moves every one of them together (PORTS.md card 241). A site may name
// its own lists and order in src/sanity/studioInterface.config.ts (menu.listItems).
// Tests: studio-places.test.ts.
// =============================================================================

import { flatItems, shortTitle, type DeskItem, type DeskModel } from './studio-desk-nav.ts';

export interface Place {
  /** The desk path that marks this place as current: "journal", or "content;announcement". */
  pane: string;
  /** Where a click lands: the folder's main list, or the pane itself. */
  open: string;
  title: string;
  /** The one document type it lists, when there is one (it then gets a count). */
  type?: string;
}

function itemAt(model: DeskModel, path: string[]): DeskItem | undefined {
  let rows: DeskItem[] = model.items;
  let found: DeskItem | undefined;
  for (const id of path) {
    found = rows.find((r) => r.id === id);
    if (!found) return undefined;
    rows = found.items ?? [];
  }
  return found;
}

function place(model: DeskModel, pane: string, title?: string): Place | null {
  const item = itemAt(model, pane.split(';'));
  if (!item) return null;
  const home = item.kind === 'folder' ? model.homes[item.id] : undefined;
  const target = home ? item.items?.find((i) => i.id === home) : item;
  return {
    pane,
    open: home ? `${pane};${home}` : pane,
    title: title ?? shortTitle(item.title),
    type: target?.kind === 'list' ? target.type : undefined,
  };
}

/**
 * Content's lists for the menu. A site's own list wins; otherwise every folder that holds a
 * list, and every table at the top of the desk.
 */
export function contentPlaces(model: DeskModel, own?: { pane: string; title?: string }[]): Place[] {
  if (own) return own.flatMap((o) => place(model, o.pane, o.title) ?? []);
  return model.items.flatMap((i) => {
    const keep = (i.kind === 'folder' && model.homes[i.id]) || (i.kind === 'list' && i.table);
    return keep ? (place(model, i.id) ?? []) : [];
  });
}

/** The place an address belongs to: the longest one its groups start with. */
export function placeFor(ids: string[], places: Place[]): Place | undefined {
  let best: Place | undefined;
  for (const p of places) {
    const fits = p.pane.split(';').every((id, i) => ids[i] === id);
    if (fits && (!best || p.pane.length > best.pane.length)) best = p;
  }
  return best;
}

/** Lists people add to now and then, not every week: left out of the New menu by default. */
const RARE = /(category|categories|group|preset|redirect|link|form|popup|private)/i;

/** What New makes when the site does not say: the document types with a list, main lists first. */
export function newTypes(model: DeskModel, limit = 6, hidden: string[] = []): string[] {
  const lists = flatItems(model).filter(
    (i) => i.kind === 'list' && i.type && !RARE.test(i.type) && !hidden.includes(i.type),
  );
  const main = lists.filter((i) => i.folder && model.homes[i.folder.id] === i.id);
  return [...new Set([...main, ...lists].map((i) => i.type as string))].slice(0, limit);
}

export type SectionLink = { label: string; pane: string; current?: boolean };
export type SectionRow = SectionLink | { label: string; menu: SectionLink[] };

/**
 * The rest of a folder, for the row of links over its table: each list by name (the fifth and
 * later go under "More"), and its single documents together under one button.
 */
export function folderSections(folder: DeskItem, path: string[], currentId: string): SectionRow[] {
  const rows = folder.items ?? [];
  const link = (i: DeskItem): SectionLink => ({
    label: shortTitle(i.title),
    pane: [...path, i.id].join(';'),
    ...(i.id === currentId ? { current: true } : {}),
  });
  const lists = rows.filter((i) => i.kind !== 'document');
  const singles = rows.filter((i) => i.kind === 'document');
  // The open list is always in sight, never inside "More".
  const shown = lists.filter((i, n) => n < 4 || i.id === currentId);
  const rest = lists.filter((i) => !shown.includes(i));
  const out: SectionRow[] = shown.map(link);
  if (singles.length === 1) out.push(link(singles[0]));
  else if (singles.length) {
    const arePages = /page/i.test(`${folder.id} ${folder.title}`);
    out.push({ label: arePages ? 'Built-in pages' : 'Settings', menu: singles.map(link) });
  }
  if (rest.length === 1) out.push(link(rest[0]));
  else if (rest.length) out.push({ label: 'More', menu: rest.map(link) });
  return out.length > 1 ? out : [];
}
