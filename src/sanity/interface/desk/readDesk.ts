// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Reading the site's desk, and drawing its plain lists as tables
// =============================================================================
// The site's structure.ts stays the one place its lists are named. Two things here:
//
//   readDesk(list)       walks the built desk into plain rows (DeskItem), which
//                        src/lib/studio-desk-nav.ts turns into the menu, crumbs and
//                        back links.
//   interfaceDesk(...)   wraps the site's desk for structureTool: it adds the overview
//                        pane and swaps every plain list of a whole type
//                        (S.documentTypeListItem) for a table, keeping the same ids, so
//                        old links still land. Hand-ordered lists, filtered lists and
//                        single documents stay exactly as the site wrote them.
//
// Only public Structure Builder calls are used (getItems, getId, getChild...).
// Docs: docs/agent/studio-interface.md ("The desk").
// =============================================================================

import { useMemo } from 'react';
import { useDocumentStore, usePerspective, useWorkspace } from 'sanity';
import type { ListBuilder, StructureBuilder, StructureResolverContext } from 'sanity/structure';
import { StackIcon } from '@sanity/icons/Stack';
import { interfaceOn, ui } from '../../../lib/studio-interface';
import {
  deskModel,
  OVERVIEW_PANE,
  setDeskModel,
  type DeskItem,
} from '../../../lib/studio-desk-nav';
import { folderSections } from '../../../lib/studio-places';
import { collectionListItem } from '../collections/CollectionPane';
import { createStructureBuilder } from '../internals';
import { ContentOverview } from './ContentOverview';

export type DeskResolver = (S: StructureBuilder, context: StructureResolverContext) => ListBuilder;

/** A list item as a builder, or as the plain object some plugins return. */
interface Row {
  id?: string;
  title?: string;
  type?: string;
  schemaType?: string | { name?: string };
  child?: unknown;
  getId?: () => string | undefined;
  getTitle?: () => string | undefined;
  getSchemaType?: () => string | { name?: string } | undefined;
  getChild?: () => unknown;
  getIcon?: () => unknown;
}

const isList = (v: unknown): v is ListBuilder =>
  typeof (v as ListBuilder | undefined)?.getItems === 'function' &&
  typeof (v as ListBuilder).items === 'function';
const typeName = (t: string | { name?: string } | undefined) =>
  typeof t === 'string' ? t : t?.name;

const idOf = (r: Row) => r.getId?.() ?? r.id;
const typeOf = (r: Row) => typeName(r.getSchemaType?.() ?? r.schemaType);
const childOf = (r: Row) => (r.getChild ? r.getChild() : r.child);

/** A plain list of a whole type, which the interface draws as a table. */
function isPlainList(r: Row): boolean {
  const type = typeOf(r);
  const id = idOf(r);
  if (!type || id !== type || ui().content?.plainLists?.includes(type)) return false;
  return typeof childOf(r) === 'function' || type === 'privatePage';
}

function kindOf(child: unknown, hasType: boolean): DeskItem['kind'] {
  const c = child as { getDocumentId?: unknown; getComponent?: unknown; type?: string } | undefined;
  if (typeof c?.getDocumentId === 'function' || c?.type === 'document') return 'document';
  if (typeof c?.getComponent === 'function' || c?.type === 'component') return 'screen';
  return hasType ? 'list' : 'screen';
}

/** The desk as plain rows. Dividers are left out. */
export function readDesk(list: unknown): DeskItem[] {
  if (!isList(list)) return [];
  return (list.getItems() ?? []).flatMap((raw): DeskItem[] => {
    const r = raw as unknown as Row;
    const id = idOf(r);
    if (!id || r.type === 'divider') return [];
    const child = childOf(r);
    const title = r.getTitle?.() ?? r.title ?? id;
    if (isList(child)) return [{ id, title, kind: 'folder', items: readDesk(child) }];
    const type = typeOf(r);
    const table = isPlainList(r);
    return [{ id, title, type, kind: table ? 'list' : kindOf(child, Boolean(type)), table }];
  });
}

/** The site's desk with tables and the overview. The desk is untouched when the interface is off. */
export function interfaceDesk(desk: DeskResolver): DeskResolver {
  return (S, context) => {
    const built = desk(S, context);
    if (!interfaceOn() || !isList(built)) return built;
    const read = readDesk(built);
    setDeskModel(deskModel(read, ui().content?.homes));

    const swap = (
      list: ListBuilder,
      items: DeskItem[],
      path: string[],
      folder?: DeskItem,
    ): ListBuilder =>
      list.items(
        (list.getItems() ?? []).map((raw) => {
          const r = raw as unknown as Row & { child: (c: unknown) => unknown };
          const id = idOf(r);
          const item = items.find((i) => i.id === id);
          if (!item || !id) return raw;
          const child = childOf(r);
          if (isList(child) && item.items) {
            return r.child(swap(child, item.items, [...path, id], item)) as typeof raw;
          }
          if (!item.table || !item.type) return raw;
          return collectionListItem(S, {
            id,
            type: item.type,
            title: item.title,
            icon: r.getIcon?.() as never,
            sections: folder ? folderSections(folder, path, id) : [],
          });
        }),
      );

    const swapped = swap(built, read, []);
    return swapped.items([
      S.listItem()
        .id(OVERVIEW_PANE)
        .title('Everything, at a glance')
        .icon(StackIcon)
        .child(S.component(ContentOverview).id(OVERVIEW_PANE).title('Content')),
      S.divider(),
      ...(swapped.getItems() ?? []),
    ]);
  };
}

/**
 * The same model for the menu and the top bar, which are on screen before Content is ever
 * opened: builds the site's desk once per person and perspective and keeps the result.
 */
export function useDeskModel(desk: DeskResolver) {
  const workspace = useWorkspace();
  const documentStore = useDocumentStore();
  const { perspectiveStack } = usePerspective();
  return useMemo(() => {
    const S = createStructureBuilder({ workspace, perspectiveStack });
    const model = deskModel(
      readDesk(desk(S, { ...workspace, documentStore, perspectiveStack })),
      ui().content?.homes,
    );
    setDeskModel(model);
    return model;
  }, [desk, workspace, documentStore, perspectiveStack]);
}
