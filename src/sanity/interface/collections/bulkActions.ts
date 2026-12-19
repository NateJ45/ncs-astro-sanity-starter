// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// Bulk Publish and Move to Trash: the writes
// =============================================================================
// The Sanity half of bulk select in the collection tables. The rules for WHICH rows get which
// action are src/lib/studio-bulk.ts; the Trash record is the kit's own pure builder
// (src/lib/studio-trash.ts buildTrashRecord), so a trashed post here is the same
// `trashedItem` the document action makes, and "Bring it back" restores it the same way.
//
// Publish: one Actions API call for the whole selection (client.action with an array is one
// transaction, so either every item publishes or none does).
// Move to Trash: one transaction PER ITEM (create the trashedItem, delete the published copy and
// the draft), so one blocked item never holds back the rest. An item something else still points
// at is skipped and counted; nothing is half-moved.
// =============================================================================

import { validateDocument, type SanityClient, type SanityDocument, type Workspace } from 'sanity';
import { blockingError } from '../../../lib/studio-bulk';
import {
  REFERRERS_QUERY,
  TRASH_TYPE,
  buildTrashRecord,
  parseTrashPayload,
  restoreDocs,
} from '../../../lib/studio-trash';

type Doc = Record<string, any>;

export interface ValidateManyResult {
  /** Ids whose draft passes validation, ready to publish. */
  ok: string[];
  /** Ids held back, with the draft's title and the first error. */
  held: { id: string; title: string; message: string }[];
}

/**
 * Run Sanity's own validation (the same rules the editor's Publish button obeys) on each
 * draft. A draft with an error is held back; warnings never block. If validation itself
 * cannot run for an item, that item is held back too, so nothing broken slips through.
 */
export async function validateMany(
  client: SanityClient,
  workspace: Workspace,
  ids: string[],
): Promise<ValidateManyResult> {
  const out: ValidateManyResult = { ok: [], held: [] };
  if (ids.length === 0) return out;
  const drafts = await client.fetch<Doc[]>(
    '*[_id in $ids]',
    { ids: ids.map((id) => `drafts.${id}`) },
    { perspective: 'raw' },
  );
  for (const id of ids) {
    const draft = drafts.find((d) => d._id === `drafts.${id}`);
    const title = typeof draft?.title === 'string' ? draft.title : '';
    if (!draft) {
      out.held.push({ id, title, message: 'there is nothing new to publish' });
      continue;
    }
    try {
      const markers = await validateDocument({
        document: draft as SanityDocument,
        workspace,
        getClient: workspace.getClient,
        environment: 'studio',
      });
      const message = blockingError(markers);
      if (message) out.held.push({ id, title, message });
      else out.ok.push(id);
    } catch {
      out.held.push({ id, title, message: 'it could not be checked' });
    }
  }
  return out;
}

/** Publish drafts. Resolves when Sanity has published all of them. */
export async function publishMany(client: SanityClient, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  await client.action(
    ids.map((id) => ({
      actionType: 'sanity.action.document.publish' as const,
      draftId: `drafts.${id}`,
      publishedId: id,
    })),
  );
}

export interface TrashManyResult {
  moved: number;
  /** Items left where they were because something else still uses them. */
  blocked: number;
  /** Items whose move failed for another reason. */
  failed: number;
  /** The first error text, for the toast. */
  firstError?: string;
  /** What each moved item was (the Trash record written for it), so Undo can put it back. */
  items: { id: string; record: Doc }[];
}

/** Move each item to the Trash, one transaction apiece. `kind` is the trashTypes name. */
export async function trashMany(
  client: SanityClient,
  type: string,
  ids: string[],
  kind: string | undefined,
): Promise<TrashManyResult> {
  const out: TrashManyResult = { moved: 0, blocked: 0, failed: 0, items: [] };
  for (const id of ids) {
    try {
      const refs = await client
        .fetch(REFERRERS_QUERY, { id, draftId: `drafts.${id}` }, { perspective: 'raw' })
        .catch(() => []);
      if (Array.isArray(refs) && refs.length > 0) {
        out.blocked += 1;
        continue;
      }
      const docs = await client.fetch<Doc[]>(
        '*[_id in $ids]',
        { ids: [id, `drafts.${id}`] },
        { perspective: 'raw' },
      );
      const published = docs.find((d) => d._id === id) ?? null;
      const draft = docs.find((d) => d._id === `drafts.${id}`) ?? null;
      const record = buildTrashRecord(type, id, published, draft, new Date().toISOString(), kind);
      await client
        .transaction()
        .create(record as { _type: string })
        .delete(id)
        .delete(`drafts.${id}`)
        .commit();
      out.moved += 1;
      out.items.push({ id, record });
    } catch (err) {
      out.failed += 1;
      out.firstError ??= err instanceof Error ? err.message : String(err);
    }
  }
  return out;
}

export interface UntrashManyResult {
  restored: number;
  failed: number;
  firstError?: string;
}

/**
 * Undo a bulk Move to Trash: write every moved item back exactly as the Trash's "Bring it back"
 * does (restoreDocs of the record's own payload, `create` so nothing made since is overwritten),
 * and remove the Trash record. One transaction per item, like the move.
 */
export async function untrashMany(
  client: SanityClient,
  items: { id: string; record: Doc }[],
): Promise<UntrashManyResult> {
  const out: UntrashManyResult = { restored: 0, failed: 0 };
  for (const { id, record } of items) {
    try {
      const docs = restoreDocs(
        parseTrashPayload(String(record.payload), String(record.originalId)),
      );
      // The Trash record was made without a fixed id, so find it by what it holds.
      const records = await client.fetch<string[]>('*[_type == $type && originalId == $id]._id', {
        type: TRASH_TYPE,
        id,
      });
      let tx = client.transaction();
      for (const d of docs) tx = tx.create(d as { _type: string });
      for (const rid of Array.isArray(records) ? records : []) tx = tx.delete(rid);
      await tx.commit();
      out.restored += 1;
    } catch (err) {
      out.failed += 1;
      out.firstError ??= err instanceof Error ? err.message : String(err);
    }
  }
  return out;
}
