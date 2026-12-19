// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Moving through Content: where a desk address lands, and the way back
// =============================================================================
// Pure rules for the Studio interface (PORTS.md card 241). Everything is worked out
// from the site's OWN desk (src/sanity/structure.ts), read once by readDesk(): its
// folders, the lists inside them and their names. So a site never types its menu
// twice, and a new list in structure.ts shows up in the side menu, the crumbs, the
// back links and the "unknown address" rule by itself.
//
//   - bare Content goes to the overview; a folder on its own to its main list;
//   - an address Content does not know goes to the overview, not Sanity's bare list;
//   - a document knows the list it was opened from, for its back link.
//
// The React side: src/sanity/interface/desk/ and shell/. Tests: studio-desk-nav.test.ts.
// Docs: docs/agent/studio-interface.md ("Moving through Content").
// =============================================================================

/** The overview pane the interface adds to the desk: where bare Content lands on a wide screen. */
export const OVERVIEW_PANE = 'overview';

/** One row of the desk, as plain data. */
export interface DeskItem {
  /** The pane id: the address segment. */
  id: string;
  title: string;
  /** The document type it lists or edits, when it has one. */
  type?: string;
  /** `folder` holds `items`; `list` is a list of documents; `document` one document; `screen` a component. */
  kind: 'folder' | 'list' | 'document' | 'screen';
  /** True for a plain list of a whole type, which the interface draws as a table. */
  table?: boolean;
  items?: DeskItem[];
}

export interface DeskModel {
  items: DeskItem[];
  /** Folder id -> the pane inside it that opens first. */
  homes: Record<string, string>;
  /** Pane id -> the name a back link or crumb uses. */
  labels: Record<string, string>;
  /** Document type -> the desk groups that open its list. */
  typeTables: Record<string, string[]>;
  /** Every pane id at the top of the desk. */
  roots: string[];
}

/** A title without the help in brackets: "Redirects (old links)" -> "Redirects". */
export const shortTitle = (title: string): string =>
  title.replace(/\s*\([^)]*\)\s*$/, '').trim() || title;

/** A list item as a builder, or as the plain object some plugins return. */
export interface DeskRow {
  id?: unknown;
  title?: unknown;
  schemaType?: unknown;
  getId?: () => unknown;
  getTitle?: () => unknown;
  getSchemaType?: () => unknown;
}

const words = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim() ? v : undefined;

/**
 * A row's id, type and title. On a builder `title`, `id` and `schemaType` are METHODS, so only
 * text counts: a row with no title of its own takes its type's title, then its id.
 */
export function rowFacts(
  r: DeskRow,
  typeTitle: (type: string) => string | undefined = () => undefined,
): { id?: string; type?: string; title: string } {
  const named = (v: unknown) =>
    words(v) ?? (v && typeof v === 'object' ? words((v as { name?: unknown }).name) : undefined);
  const id = words(r.getId?.()) ?? words(r.id);
  const type = named(r.getSchemaType?.()) ?? named(r.schemaType);
  const title =
    words(r.getTitle?.()) ?? words(r.title) ?? (type ? words(typeTitle(type)) : undefined) ?? id;
  return { id, type, title: title ?? '' };
}

/**
 * Build the model from the desk's rows. `homes` is the site's own choice of a folder's main
 * list; otherwise it is the first table in the folder, then the first other list.
 */
export function deskModel(items: DeskItem[], homes: Record<string, string> = {}): DeskModel {
  const model: DeskModel = {
    items,
    homes: {},
    labels: { root: 'Content', [OVERVIEW_PANE]: 'Content' },
    typeTables: {},
    roots: items.map((i) => i.id),
  };
  const visit = (rows: DeskItem[], path: string[]) => {
    for (const row of rows) {
      const here = [...path, row.id];
      if (!(row.id in model.labels)) model.labels[row.id] = shortTitle(row.title);
      if (row.kind === 'folder') {
        const inside = row.items ?? [];
        const home =
          inside.find((i) => i.id === homes[row.id]) ??
          inside.find((i) => i.table) ??
          inside.find((i) => i.kind === 'list');
        if (home) model.homes[row.id] = home.id;
        visit(inside, here);
      } else if (row.kind === 'list' && row.type && !(row.type in model.typeTables)) {
        model.typeTables[row.type] = here;
      }
    }
  };
  visit(items, []);
  return model;
}

/** Every list and single document of the desk, with the folder it sits in. */
export function flatItems(model: DeskModel): (DeskItem & { path: string[]; folder?: DeskItem })[] {
  const out: (DeskItem & { path: string[]; folder?: DeskItem })[] = [];
  const visit = (rows: DeskItem[], path: string[], folder?: DeskItem) => {
    for (const row of rows) {
      if (row.kind === 'folder') visit(row.items ?? [], [...path, row.id], row);
      else out.push({ ...row, path: [...path, row.id], folder });
    }
  };
  visit(model.items, []);
  return out;
}

/** Whether the desk lists this table's type somewhere else too: a drag-to-order list. */
export const hasSecondList = (model: DeskModel, table: DeskItem): boolean =>
  flatItems(model).some((i) => i.type === table.type && i.kind !== 'document' && i.id !== table.id);

let current: DeskModel = deskModel([]);

/** Set by the interface when it has read the desk (and by the tests). */
export function setDeskModel(model: DeskModel): void {
  current = model;
}
export const getDeskModel = (): DeskModel => current;

/** The groups of a desk address, as written ("posts", "post", "abc123,view=edit"). */
export function deskGroups(pathname: string): string[] | null {
  const m = /\/structure(?:\/([^/?#]*))?\/?(?:[?#]|$)/.exec(pathname);
  if (!m) return null;
  const rest = decodeURIComponent(m[1] ?? '');
  return rest ? rest.split(';').filter(Boolean) : [];
}

/** The groups of a document type's table, or null when the type has none of its own. */
export function tableForType(type: string | null | undefined): string[] | null {
  return (type && current.typeTables[type]) || null;
}

/**
 * A document opened by a link rather than from its list. "__edit__<id>" is the open document;
 * "__resolve__<id>" is the same document for the moment Sanity 7 is still finding its list, which
 * on a slow connection lasts seconds. Neither is an address Content does not know.
 */
const BY_LINK = /^__(edit|resolve)__/;

/** "__edit__abc,type=post" -> { id: 'abc', type: 'post' }; null for any other group. */
export function parseIntentGroup(group: string | undefined): { id: string; type: string } | null {
  if (!group || !BY_LINK.test(group)) return null;
  const [head, ...settings] = group.split('|')[0].split(',');
  const type = settings.find((p) => p.startsWith('type='))?.slice(5);
  return type ? { id: head.replace(BY_LINK, ''), type } : null;
}

/** The pane id a group starts with ("abc123,view=edit" -> "abc123"; siblings split by "|"). */
export function groupId(group: string): string {
  return group
    .split('|')[0]
    .split(',')[0]
    .replace(BY_LINK, '');
}

/**
 * An address whose first pane is not one Content has ("#/structure/staff") shows Sanity's bare
 * list. Send it to the overview instead. `isType` says whether a name is a document type (a
 * type's own list or singleton document). Returns the new groups, or null to stay.
 */
export function unknownPaneRedirect(
  groups: string[],
  isType: (name: string) => boolean = () => false,
): string[] | null {
  if (groups.length === 0) return null;
  if (BY_LINK.test(groups[0])) return null;
  const id = groupId(groups[0]);
  if (!id) return null;
  // Before the desk has been read there is nothing to judge by: leave the address alone.
  if (current.roots.length === 0 || id === OVERVIEW_PANE || current.roots.includes(id)) return null;
  if (isType(id)) return null;
  return [OVERVIEW_PANE];
}

/**
 * Where a wide screen moves a thin desk address, as the new groups, or null to stay.
 * Bare Content -> the overview; a folder alone -> its main table.
 */
export function deskRedirect(groups: string[]): string[] | null {
  if (groups.length === 0) return [OVERVIEW_PANE];
  if (groups.length === 1) {
    const id = groupId(groups[0]);
    const home = current.homes[id];
    // Only the bare folder moves: a folder with settings (",view=...") is left alone.
    if (home && groups[0] === id) return [id, home];
  }
  return null;
}

/** The desk path for a set of groups ("/studio" + "/structure/posts;post"). */
export function deskPath(basePath: string, groups: string[]): string {
  const base = basePath.replace(/\/+$/, '');
  return groups.length ? `${base}/structure/${groups.join(';')}` : `${base}/structure`;
}

/** Where a sidebar Content link opens: the folder's main table, or the pane itself. */
export function sidebarTarget(pane: string): string {
  return current.homes[pane] ? `${pane};${current.homes[pane]}` : pane;
}

export interface BackLink {
  /** "Posts": the list the document was opened from. */
  label: string;
  /** The groups to go back to (the document's group and everything after it dropped). */
  groups: string[];
}

/**
 * The editor's back link. `paneIndex` is Sanity's index of the document pane (the root
 * list is 0, so the document's group is groups[paneIndex - 1]). Returns null when the
 * document is not in this address (a dialog, another tool).
 */
export function backLinkFor(
  groups: string[],
  paneIndex: number,
  documentType?: string | null,
): BackLink | null {
  const at = paneIndex - 1;
  if (at < 0 || at >= groups.length) return null;
  // A document opened by intent (a New button, the New menu, a guide link) arrives as the
  // only group ("__edit__<id>,type=post"): the list it belongs to comes from its type.
  const byIntent = at === 0 && BY_LINK.test(groups[0]);
  const table = byIntent ? tableForType(parseIntentGroup(groups[0])?.type ?? documentType) : null;
  if (table) {
    return { label: current.labels[table[table.length - 1]] ?? 'Back', groups: table };
  }
  const parent = at === 0 ? 'root' : groupId(groups[at - 1]);
  // A folder skipped on a wide screen is named by the folder (its own table carries the name).
  return { label: current.labels[parent] ?? 'Back', groups: groups.slice(0, at) };
}

/** "Posts / Spring news": the words a screen reader hears for the whole trail. */
export function breadcrumbText(back: BackLink | null, title: string | null | undefined): string {
  const name = (title ?? '').trim() || 'Untitled';
  return back ? `${back.label} / ${name}` : name;
}
