// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Document-action wrappers: Publish status, and Undo
// =============================================================================
// Three wrappers, applied in sanity.config.ts to the actions Sanity and the kit
// already give every document. None of them changes what an action does, its
// label, its shortcut or when it is disabled; each only adds a note afterwards.
//
//   withPublishStatus    after a Publish lands, "Published. Updating the
//                        website..." and then "Live on the website"
//                        (./publishWatch.tsx).
//   withUndoUnpublish    after Unpublish, a toast with Undo (publish it again). Sanity's own
//                        Unpublish never shows in the Drafts view, so takeOffAction.tsx is the
//                        interface action that does the job there.
//   withoutShortcut     drops a keyboard shortcut (used for the permanent Delete).
//
// Move to Trash is no longer wrapped: the kit's own action pushes a second toast and leaves the
// editor open on a deleted document, so trashAction.tsx replaces it. Sanity's stock Publish and Unpublish
// are watched the way the kit's own publish note does it, by what the document
// looks like afterwards, because their onComplete can come before the change has
// landed. Undo uses `create`, never `createOrReplace`, so it can never overwrite
// something made since. The rules are in src/lib/studio-editor-polish.ts.
// =============================================================================

import { useEffect, useRef, useState } from 'react';
import {
  useClient,
  type DocumentActionComponent,
  type DocumentActionProps,
  type SanityClient,
} from 'sanity';
import { Button } from '@sanity/ui';
import { useToast } from '@sanity/ui/toast';
import {
  UNDO_MS,
  planUndoUnpublish,
  showsOnSite,
  type UndoPlan,
} from '../../../lib/studio-editor-polish';
import { publishedId } from '../../../lib/studio-trash';
import { API_VERSION } from '../../kit/shared';
import { KitToastBody } from '../../kit/ui';
import { SITE_URL_FOR_PREVIEW } from '../../urls';
import { livePathFor } from './layout';
import { cancelPublishWatch, reportPublish, type PushToast } from './publishWatch';

export type Doc = Record<string, any>;
type Wrapper = (action: DocumentActionComponent) => DocumentActionComponent;

const errText = (err: unknown) => (err instanceof Error ? err.message : String(err));

/** The public address of a document, or the home page for a type with no page of its own. */
export function addressFor(type: string, doc: Doc | null | undefined): string {
  return `${SITE_URL_FOR_PREVIEW}${livePathFor(type, doc ?? undefined) ?? '/'}`;
}

/** A wrapper keeps one identity per wrapped action, or React remounts it every render. */
function memoWrapper(make: (action: DocumentActionComponent) => DocumentActionComponent): Wrapper {
  const cache = new WeakMap<DocumentActionComponent, DocumentActionComponent>();
  return (action) => {
    const hit = cache.get(action);
    if (hit) return hit;
    const made = make(action);
    cache.set(action, made);
    return made;
  };
}

// -----------------------------------------------------------------------------
// The toast with an Undo button
// -----------------------------------------------------------------------------

export function UndoBody({
  text,
  label,
  onUndo,
}: {
  text: string;
  label: string;
  onUndo: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <KitToastBody>
      <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
        <span>{text}</span>
        <Button
          text={busy ? 'Working...' : label}
          mode="ghost"
          tone="primary"
          fontSize={1}
          padding={2}
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void onUndo();
          }}
        />
      </span>
    </KitToastBody>
  );
}

/** Run an undo plan in ONE transaction: nothing changes unless all of it does. */
export async function runPlan(client: SanityClient, plan: UndoPlan, removeIds: string[] = []) {
  let tx = client.transaction();
  for (const doc of plan.create) tx = tx.create(doc as { _type: string });
  for (const id of [...plan.remove, ...removeIds]) tx = tx.delete(id);
  await tx.commit();
}

export function offerUndo(
  push: PushToast,
  id: string,
  title: string,
  text: string,
  label: string,
  undo: () => Promise<void>,
  failTitle: string,
) {
  push({
    id,
    status: 'info',
    title,
    description: (
      <UndoBody
        text={text}
        label={label}
        onUndo={async () => {
          try {
            await undo();
          } catch (err) {
            push({
              id,
              status: 'error',
              title: failTitle,
              description: `Nothing was changed. Please try again. (${errText(err)})`,
              closable: true,
            });
          }
        }}
      />
    ),
    duration: UNDO_MS,
    closable: true,
  });
}

// -----------------------------------------------------------------------------
// Publish: "Updating the website..." then "Live on the website"
// -----------------------------------------------------------------------------

/** How long after pressing Publish a landed publish still counts as ours. */
const PUBLISH_WINDOW_MS = 2 * 60_000;

export const withPublishStatus: Wrapper = memoWrapper((publishAction) => {
  const Wrapped: DocumentActionComponent = (props: DocumentActionProps) => {
    // Hooks first and unconditionally, as the kit's publish note does.
    const toast = useToast();
    // Armed by pressing Publish on THIS document; stale after a couple of minutes, so a publish
    // that never happened (a cancelled dialog) cannot announce a later one, and another
    // document opened in the same pane never inherits it.
    const armed = useRef<{ id: string; rev: string; at: number } | null>(null);
    const original = publishAction(props);
    const draftRev = props.draft?._rev ?? null;
    const publishedRev = props.published?._rev ?? null;

    useEffect(() => {
      const a = armed.current;
      if (a === null) return;
      if (a.id !== publishedId(props.id) || Date.now() - a.at > PUBLISH_WINDOW_MS) {
        armed.current = null;
        return;
      }
      // Landed: the draft has gone and the published copy has a new revision.
      // A failed publish leaves the draft, so it never shows the note.
      if (!draftRev && publishedRev && publishedRev !== a.rev) {
        armed.current = null;
        if (showsOnSite(props.type)) {
          reportPublish(
            toast.push,
            addressFor(props.type, props.published),
            props.published?._updatedAt,
            { id: a.id, rev: publishedRev },
          );
        }
      }
    }, [draftRev, publishedRev, toast, props.type, props.published, props.id]);

    if (!original) return original;
    return {
      ...original,
      onHandle: () => {
        armed.current = { id: publishedId(props.id), rev: publishedRev ?? '', at: Date.now() };
        original.onHandle?.();
      },
    };
  };
  // Keep the stock identity, so anything filtering on `action === 'publish'`
  // (the singleton rules and the slug redirect in sanity.config.ts) still sees it.
  Wrapped.action = publishAction.action;
  Wrapped.displayName = 'PublishWithStatus';
  return Wrapped;
});

// -----------------------------------------------------------------------------
// Unpublish: Undo = publish it again
// -----------------------------------------------------------------------------

/** How long after pressing Unpublish a vanished published copy still counts as ours. */
const UNPUBLISH_WINDOW_MS = 2 * 60_000;

export const withUndoUnpublish: Wrapper = memoWrapper((unpublishAction) => {
  const Wrapped: DocumentActionComponent = (props: DocumentActionProps) => {
    const client = useClient({ apiVersion: API_VERSION });
    const toast = useToast();
    const armed = useRef<{ at: number; published: Doc | null; hadDraft: boolean } | null>(null);
    const original = unpublishAction(props);
    const gone = !props.published;

    useEffect(() => {
      const a = armed.current;
      if (!a || !gone) return;
      armed.current = null;
      if (!a.published || Date.now() - a.at > UNPUBLISH_WINDOW_MS) return;
      const { published, hadDraft } = a;
      const pub = publishedId(props.id);
      cancelPublishWatch(pub);
      offerUndo(
        toast.push,
        `si-undo-unpublish-${pub}`,
        'Taken off the website',
        'Your changes are kept as a draft.',
        'Undo',
        async () => {
          await runPlan(client, planUndoUnpublish(pub, published, hadDraft));
          toast.push({
            id: `si-undo-unpublish-${pub}`,
            status: 'success',
            title: 'Back on the website',
            description: <KitToastBody>It is published again, as it was.</KitToastBody>,
            duration: 8000,
            closable: true,
          });
          if (showsOnSite(props.type)) {
            reportPublish(toast.push, addressFor(props.type, published), undefined, {
              id: pub,
              rev: `undo-${Date.now()}`,
            });
          }
        },
        'It could not be put back',
      );
    }, [gone, client, toast, props.id, props.type]);

    if (!original) return original;
    return {
      ...original,
      onHandle: () => {
        armed.current = {
          at: Date.now(),
          published: (props.published as Doc | null) ?? null,
          hadDraft: Boolean(props.draft),
        };
        original.onHandle?.();
      },
    };
  };
  Wrapped.action = unpublishAction.action;
  Wrapped.displayName = 'UnpublishWithUndo';
  return Wrapped;
});

// -----------------------------------------------------------------------------
// A shortcut taken away (the permanent Delete: one keystroke from a menu is too close)
// -----------------------------------------------------------------------------

export const withoutShortcut: Wrapper = memoWrapper((action) => {
  const Wrapped: DocumentActionComponent = (props: DocumentActionProps) => {
    const original = action(props);
    if (!original) return original;
    return { ...original, shortcut: undefined };
  };
  Wrapped.action = action.action;
  Wrapped.displayName = `${action.displayName ?? 'Action'}WithoutShortcut`;
  return Wrapped;
});

/** The kit's Move to Trash has no `action` name, so it is found by its display name. */
export const isMoveToTrash = (a: DocumentActionComponent) => a.displayName === 'MoveToTrashAction';
