// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// The collection table as a desk pane
// =============================================================================
// collectionListItem() is what interfaceDesk() (../desk/readDesk.ts) puts in the desk in place of a
// plain document list: a list item whose pane is the table (CollectionTableView.tsx) and whose child
// is the normal editor for whichever row is clicked, so the editor still opens to the right.
// The pane id stays the old list's id, so links such as 'journal;journalEntry' keep working.
//
// Reads use the editor's own session in the raw perspective (drafts included), then
// rowsFromDocs() folds each draft and its published copy into one row. The list refreshes
// when anything of that type changes (a live listener; where a listener is not allowed it
// refreshes when the window is focused instead). A failed read says so in words.
// =============================================================================
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useClient, useSchema, useWorkspace } from 'sanity';
import { useToast } from '@sanity/ui/toast';
import { useMediaIndex } from '@sanity/ui';
import { useRouter } from 'sanity/router';
import { usePaneRouter, type StructureBuilder } from 'sanity/structure';
import type { ComponentType } from 'react';
import {
  collectionQuery,
  rowsFromDocs,
  type CollectionDef,
  type CollectionRow,
  type RawDoc,
} from '../../../lib/studio-collections';
import { API_VERSION, PUBLISHED_EVENT } from '../../kit/shared';
import { KitToastBody } from '../../kit/ui';
import { kitConfig } from '../../kit.config';
import { canTrashType, countNoun, doneText, heldBackText } from '../../../lib/studio-bulk';
import { publishMany, trashMany, untrashMany, validateMany } from './bulkActions';
import { UndoBody } from '../editor/actionWrappers';
import { UNDO_MS } from '../../../lib/studio-editor-polish';
import { useStartNew } from '../shell/StartFrom';
import { CollectionTableView, type CollectionNav } from './CollectionTableView';
import { collectionFor } from './defs';
import type { SectionRow } from '../../../lib/studio-places';
import { useStudioLink } from '../../kit/shared';
import { deskGroups, deskPath } from '../../../lib/studio-desk-nav';
import { studioPathname } from '../desk/focusState';
import { SITE_URL_FOR_PREVIEW } from '../../urls';

const panes = new Map<string, () => ReactNode>();

/** One pane component per type and folder, kept, so a desk rebuild never remounts an open table. */
/** Private pages live under the `privatePage.` id path, which Sanity never serves publicly (card 122). */
const storedId = (type: string, id: string) =>
  type !== 'privatePage' || id.startsWith('privatePage.')
    ? id
    : `privatePage.${id.replace(/^drafts\./, '')}`;

function paneFor(type: string, sections: SectionRow[]): () => ReactNode {
  const cacheKey = `${type}:${JSON.stringify(sections)}`;
  const cached = panes.get(cacheKey);
  if (cached) return cached;

  function CollectionPane() {
    const schema = useSchema();
    // The type came from the desk, which is built from this same schema, so it is always there.
    const def = collectionFor(schema, type) as CollectionDef;
    const client = useClient({ apiVersion: API_VERSION });
    const router = useRouter();
    const startNew = useStartNew();
    const { ChildLink, routerPanesState, groupIndex } = usePaneRouter();
    const [rows, setRows] = useState<CollectionRow[] | null>(null);
    const [error, setError] = useState(false);
    const toast = useToast();
    const workspace = useWorkspace();
    const { basePath } = workspace;
    const linkTo = useStudioLink();
    const wide = useMediaIndex() >= 3;
    const nav = useMemo<CollectionNav | undefined>(() => {
      if (!sections.length) return undefined;
      const link = (s: { label: string; pane: string; current?: boolean }) => {
        const l = linkTo({ pane: s.pane });
        return { label: s.label, href: l.href, onClick: l.onClick, current: s.current };
      };
      return {
        sections: sections.map((s) =>
          'menu' in s ? { label: s.label, menu: s.menu.map(link) } : link(s),
        ),
      };
    }, [linkTo]);

    const load = useCallback(async () => {
      try {
        const raw = await client.fetch<RawDoc[]>(
          collectionQuery(def),
          { type },
          { perspective: 'raw' },
        );
        setRows(rowsFromDocs(raw, def));
        setError(false);
      } catch {
        setError(true);
      }
    }, [client, def]);

    useEffect(() => {
      void load();
      // A change to any document of this type refreshes the list, after a short pause so a
      // burst of keystrokes in the editor is one read.
      // The listener also reads once when it connects ('welcome'): a change saved between the
      // first read and the connection would otherwise be missed (a brand-new post showed as "T").
      let timer: ReturnType<typeof setTimeout> | undefined;
      const again = () => {
        clearTimeout(timer);
        timer = setTimeout(() => void load(), 600);
      };
      let sub: { unsubscribe: () => void } | undefined;
      try {
        sub = client
          .listen(
            '*[_type == $type]',
            { type },
            { visibility: 'query', events: ['welcome', 'mutation'] },
          )
          .subscribe({ next: again, error: () => undefined });
      } catch {
        // No listener here: the focus refresh below still keeps it fresh.
      }
      window.addEventListener('focus', again);
      return () => {
        clearTimeout(timer);
        sub?.unsubscribe();
        window.removeEventListener('focus', again);
      };
    }, [client, load]);

    const canTrash = canTrashType(type, kitConfig.trashTypes);
    const errText = (err: unknown) => (err instanceof Error ? err.message : String(err));

    // Bulk Publish: run Sanity's own validation first (the same rules as the editor's Publish
    // button), hold back anything with an error, publish the rest in one Actions API call.
    const onPublish = useCallback(
      async (ids: string[]) => {
        try {
          const { ok, held } = await validateMany(client, workspace, ids);
          if (ok.length > 0) await publishMany(client, ok);
          const heldLine = heldBackText(held);
          if (ok.length > 0) {
            toast.push({
              status: held.length ? 'warning' : 'success',
              title: doneText(ok.length, def.noun, 'published'),
              description: (
                <KitToastBody>
                  {held.length ? `${heldLine} ` : ''}
                  {ok.length === 1 ? 'It goes' : 'They go'} on the website in a few minutes.
                </KitToastBody>
              ),
              duration: held.length ? 12000 : 8000,
              closable: true,
            });
            window.dispatchEvent(new Event(PUBLISHED_EVENT));
          } else {
            toast.push({
              status: 'warning',
              title: 'Nothing was published',
              description: <KitToastBody>{heldLine}</KitToastBody>,
              duration: 12000,
              closable: true,
            });
          }
          await load();
          // Keep the held-back rows selected so they are easy to open and fix.
          return held.length === 0;
        } catch (err) {
          toast.push({
            status: 'error',
            title: 'They could not be published',
            description: `Nothing was changed. Please try again. (${errText(err)})`,
            closable: true,
          });
          return false;
        }
      },
      [client, def, workspace, toast, load],
    );

    // Bulk Move to Trash: one transaction per item, so a blocked one never holds back the rest.
    const onTrash = useCallback(
      async (ids: string[]) => {
        const r = await trashMany(client, type, ids, kitConfig.trashTypes[type]);
        const undoId = `si-undo-bulk-trash-${Date.now()}`;
        const left = r.blocked + r.failed;
        if (r.moved > 0) {
          toast.push({
            id: undoId,
            status: left ? 'warning' : 'success',
            title: doneText(r.moved, def.noun, 'moved to Trash'),
            description: (
              <UndoBody
                text={`${
                  left
                    ? `${countNoun(r.blocked, def.noun)} still used by something else stayed where ${r.blocked === 1 ? 'it was' : 'they were'}${r.failed ? `, and ${r.failed} could not be moved` : ''}. `
                    : ''
                }Undo puts ${r.moved === 1 ? 'it back where it was' : 'them back where they were'}.`}
                label="Undo"
                onUndo={async () => {
                  const back = await untrashMany(client, r.items);
                  toast.push({
                    id: undoId,
                    status: back.failed ? 'warning' : 'success',
                    title: back.restored
                      ? `${countNoun(back.restored, def.noun)} back`
                      : 'They could not be put back',
                    description: back.failed
                      ? `${back.failed} could not be put back. Open Trash (bring things back) in Content to get ${back.failed === 1 ? 'it' : 'them'}. (${back.firstError ?? ''})`
                      : back.restored === 1
                        ? 'It is back where it was.'
                        : 'They are back where they were.',
                    duration: 8000,
                    closable: true,
                  });
                  await load();
                }}
              />
            ),
            duration: Math.max(UNDO_MS, 12000),
            closable: true,
          });
        } else {
          toast.push({
            status: 'error',
            title: 'Nothing was moved to Trash',
            description: r.blocked
              ? 'Something else on the website still uses these. Change that first, then try again.'
              : `Nothing was changed. Please try again. (${r.firstError ?? ''})`,
            closable: true,
          });
        }
        await load();
        return r.moved > 0;
      },
      [client, def, toast, load],
    );

    // The document open to the right of this pane, by its published id.
    const openId = useMemo(() => {
      const next = routerPanesState[groupIndex + 1]?.[0]?.id;
      return next ? next.replace(/^drafts\./, '') : null;
    }, [routerPanesState, groupIndex]);

    return (
      <CollectionTableView
        def={def}
        rows={rows}
        error={error}
        openId={openId}
        nav={nav}
        siteUrl={SITE_URL_FOR_PREVIEW}
        bulk={{ canTrash, onPublish, onTrash }}
        onNew={() => {
          if (!def.privateIds) return startNew(type);
          // A private page is made from this list, not the global Create: the new id goes in the
          // address and the child resolver files it under privatePage. (privatePage-id-path).
          const groups = deskGroups(studioPathname()) ?? [];
          router.navigateUrl({
            path: deskPath(basePath, [...groups.slice(0, groupIndex + 1), crypto.randomUUID()]),
          });
        }}
        renderLink={(row, children, className) => (
          <span className={className}>
            {/* On a wide screen the document opens in Sanity's focus mode (the whole canvas,
                ../editor/FocusBar.tsx); on a phone it is one pane anyway. */}
            <ChildLink childId={row.id} childParameters={wide ? { mode: 'focus' } : undefined}>
              {children}
            </ChildLink>
          </span>
        )}
      />
    );
  }
  CollectionPane.displayName = `CollectionPane(${type})`;
  panes.set(cacheKey, CollectionPane);
  return CollectionPane;
}

/**
 * A desk list item that opens as the table. `id` is the item's old id (keep it: links name it).
 * Clicking a row opens that document in the normal editor pane to the right.
 */
export function collectionListItem(
  S: StructureBuilder,
  o: {
    id: string;
    type: string;
    title: string;
    icon?: ComponentType;
    /** The rest of its folder, as a row of links over the table. */
    sections?: SectionRow[];
    /** Another list of this type is in the desk (a drag-to-order list). */
    shared?: boolean;
  },
) {
  const item = S.listItem()
    .id(o.id)
    .title(o.title)
    .schemaType(o.type)
    .child(
      S.component(paneFor(o.type, o.sections ?? []))
        .id(`${o.id}-table`)
        .title(o.title)
        // A link to a document opens it in the first list that takes the type. With a drag-to-order
        // list beside this one, that has to be this one, so Back and the menu name it.
        .canHandleIntent((intent, params) =>
          Boolean(o.shared && intent === 'edit' && params?.type === o.type),
        )
        // S.defaultDocument(), not S.document(): only this one runs the site's defaultDocumentNode, which
        // is where the per-type tabs ("Used on", a Google preview) come from.
        .child((childId: string) => {
          const documentId = storedId(o.type, childId);
          return S.defaultDocument({ schemaType: o.type, documentId }).documentId(documentId);
        }),
    );
  return o.icon ? item.icon(o.icon) : item;
}
