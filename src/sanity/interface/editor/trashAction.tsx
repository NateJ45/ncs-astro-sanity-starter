// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Move to Trash from an open document: one toast, then back to the list
// =============================================================================
// The kit's Move to Trash (src/sanity/kit/trash.tsx, PORTABLE, so not edited) writes the Trash
// record and deletes the document, then pushes its own toast and leaves the editor open on a
// document that no longer exists (Sanity then shows "This document has been deleted. Restore most
// recent revision"). That toast is inside the kit's component and there is no switch for it, so
// sanity.config.ts swaps the kit's action for this one. It keeps the same label, icon, tone, the
// "anything still uses it?" check, the dialogs and the same write (buildTrashRecord and a single
// transaction, from the PORTABLE src/lib/studio-trash.ts), and changes only what follows:
//
//   - ONE toast: "Moved to Trash. It comes off the website in a few minutes." with Undo.
//   - the editor goes back to the document's list (the same place the focus bar's back link goes).
//   - Undo puts it back exactly as it was and opens nothing.
//   - a pending "Live on the website" note for this document is dropped (publishWatch.tsx).
// =============================================================================

import { useState } from 'react';
import {
  useClient,
  useWorkspace,
  type DocumentActionComponent,
  type DocumentActionProps,
} from 'sanity';
import { useRouter } from 'sanity/router';
import { useToast } from '@sanity/ui/toast';
import { TrashIcon } from '@sanity/icons/Trash';
import { planUndoTrash, showsOnSite } from '../../../lib/studio-editor-polish';
import { backLinkFor, deskGroups, deskPath } from '../../../lib/studio-desk-nav';
import {
  REFERRERS_QUERY,
  TRASH_TYPE,
  buildTrashRecord,
  publishedId,
  referrersMessage,
} from '../../../lib/studio-trash';
import { studioPathname } from '../desk/focusState';
import { API_VERSION } from '../../kit/shared';
import { KitToastBody } from '../../kit/ui';
import { offerUndo, runPlan, addressFor, type Doc } from './actionWrappers';
import { cancelPublishWatch, reportPublish } from './publishWatch';

const errText = (err: unknown) => (err instanceof Error ? err.message : String(err));

export function makeMoveToTrash(
  kinds: Record<string, string>,
  helperName: string,
): DocumentActionComponent {
  const StudioMoveToTrash: DocumentActionComponent = (props: DocumentActionProps) => {
    const { id, type, draft, published, onComplete } = props;
    const client = useClient({ apiVersion: API_VERSION });
    const toast = useToast();
    const router = useRouter();
    const { basePath } = useWorkspace();
    const [stage, setStage] = useState<'idle' | 'confirm' | 'blocked' | 'busy'>('idle');
    const [blockedBy, setBlockedBy] = useState('');
    const close = () => setStage('idle');

    const moveIt = async () => {
      setStage('busy');
      const pub = publishedId(id);
      try {
        const record = buildTrashRecord(
          type,
          pub,
          published,
          draft,
          new Date().toISOString(),
          kinds[type],
        );
        await client
          .transaction()
          .create(record as { _type: string })
          .delete(pub)
          .delete(`drafts.${pub}`)
          .commit();
        cancelPublishWatch(pub);
        const was = {
          published: (published as Doc | null) ?? null,
          draft: (draft as Doc | null) ?? null,
        };
        // One toast, with Undo. It outlives this component, so it uses only what was captured here.
        offerUndo(
          toast.push,
          `si-undo-trash-${pub}`,
          'Moved to Trash',
          'It comes off the website in a few minutes.',
          'Undo',
          async () => {
            const plan = planUndoTrash(pub, was.published, was.draft);
            // The Trash record was made without a fixed id, so find it by what it holds.
            const records = await client.fetch<string[]>(
              '*[_type == $type && originalId == $id]._id',
              { type: TRASH_TYPE, id: pub },
            );
            await runPlan(client, plan, Array.isArray(records) ? records : []);
            toast.push({
              id: `si-undo-trash-${pub}`,
              status: 'success',
              title: 'It is back',
              description: <KitToastBody>It is back where it was.</KitToastBody>,
              duration: 8000,
              closable: true,
            });
            if (was.published && showsOnSite(type)) {
              reportPublish(toast.push, addressFor(type, was.published), undefined, { id: pub });
            }
          },
          'It could not be put back',
        );
        // Leave the editor: the document is gone. Back to its list, as the focus bar's link does.
        const groups = deskGroups(studioPathname());
        const back = groups ? backLinkFor(groups, groups.length, type) : null;
        onComplete();
        if (back) router.navigateUrl({ path: deskPath(basePath, back.groups) });
      } catch (err) {
        toast.push({
          status: 'error',
          title: 'It could not be moved to Trash',
          description: `Nothing was changed. Please try again, or ask ${helperName}. (${errText(err)})`,
          closable: true,
        });
      } finally {
        setStage('idle');
      }
    };

    return {
      label: stage === 'busy' ? 'Moving to Trash...' : 'Move to Trash',
      icon: TrashIcon,
      tone: 'critical',
      disabled: stage === 'busy' || !(draft || published),
      onHandle: async () => {
        // Check first whether anything still uses it, so removing it does not
        // leave a page pointing at nothing.
        setStage('busy');
        try {
          const pub = publishedId(id);
          const rows = await client.fetch(REFERRERS_QUERY, { id: pub, draftId: `drafts.${pub}` });
          const message = referrersMessage(Array.isArray(rows) ? rows : []);
          if (message) {
            setBlockedBy(message);
            setStage('blocked');
            return;
          }
        } catch {
          // The transaction itself refuses to delete anything still referenced,
          // so going on is safe.
        }
        setStage('confirm');
      },
      dialog:
        stage === 'confirm'
          ? {
              type: 'confirm',
              tone: 'critical',
              message:
                'Move this to Trash? It comes off the website, and you can bring it back from Trash if you change your mind.',
              confirmButtonText: 'Yes, move it to Trash',
              cancelButtonText: 'No, keep it',
              onCancel: close,
              onConfirm: () => void moveIt(),
            }
          : stage === 'blocked'
            ? {
                type: 'dialog',
                header: 'This cannot go in the Trash yet',
                content: (
                  <p style={{ fontSize: '1rem', lineHeight: 1.6, margin: 0 }}>{blockedBy}</p>
                ),
                onClose: close,
              }
            : null,
    };
  };
  StudioMoveToTrash.displayName = 'StudioMoveToTrash';
  return StudioMoveToTrash;
}
