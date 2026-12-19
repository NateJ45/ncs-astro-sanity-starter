// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Archive / Restore a page, with a "Publish now" in the toast
// =============================================================================
// The starter's own Archive action (src/sanity/components/pageActions.tsx, a PORTABLE
// file, so it is not edited here) flips the page's `archived` flag and then says "Publish
// to make that live". Until that Publish the website is unchanged (the site is statically
// built, CLAUDE.md rule 6) while the editor still showed "Live". This stands in for it in
// sanity.config.ts, keeping the same label, icon and the same write (setPageArchived from
// the PORTABLE pageOps.ts), and changes only what happens next:
//
//   - when the page has unpublished changes (a draft), the toast carries a "Publish now"
//     button: it publishes that draft the way the editor's own Publish does (the Actions
//     API) and starts the "Updating the website..." note;
//   - the status pill reads "Archived, not published yet" until then (src/lib/studio-status.ts).
//
// Archiving never publishes by itself: a draft can hold other unfinished edits, so the editor
// chooses. Docs: docs/agent/studio-interface.md.
// =============================================================================
import { useState } from 'react';
import { useClient, type DocumentActionComponent, type DocumentActionDescription } from 'sanity';
import { useToast } from '@sanity/ui/toast';
import { ArchiveIcon } from '@sanity/icons/Archive';
import { RestoreIcon } from '@sanity/icons/Restore';
import { setPageArchived, type PageOpsClient } from '../../pageOps';
import { isPageType } from '../../../lib/studio-interface';
import { API_VERSION } from '../../kit/shared';
import { KitToastBody } from '../../kit/ui';
import { reportPublish } from './publishWatch';
import { UndoBody } from './actionWrappers';

const baseId = (id: string) => id.replace(/^drafts\./, '');

export const archivePageActionWithPublish: DocumentActionComponent = (props) => {
  const client = useClient({ apiVersion: API_VERSION });
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  if (!isPageType(props.type)) return null;
  const doc = props.draft ?? props.published;
  if (!doc) return null;

  const archived = (doc as { archived?: boolean }).archived === true;
  const title = (doc as { title?: string }).title || 'this page';
  const hadDraft = Boolean(props.draft);
  const id = baseId(props.id);
  const toastId = `si-archive-${id}`;

  return {
    label: busy ? 'Working...' : archived ? 'Restore' : 'Archive',
    icon: archived ? RestoreIcon : ArchiveIcon,
    disabled: busy,
    tone: archived ? 'positive' : 'caution',
    title: archived
      ? 'Put this page back on the site. It shows again once you publish.'
      : 'Take this page off the site but keep it here. It leaves the site once you publish.',
    onHandle: async () => {
      setBusy(true);
      try {
        await setPageArchived(client as unknown as PageOpsClient, id, !archived);
        const verb = archived ? 'Restored' : 'Archived';
        if (hadDraft) {
          toast.push({
            id: toastId,
            status: 'info',
            title: `${verb} "${title}"`,
            description: (
              <UndoBody
                text={
                  archived
                    ? 'It comes back on the website when you publish.'
                    : 'It leaves the website when you publish.'
                }
                label="Publish now"
                onUndo={async () => {
                  try {
                    await client.action({
                      actionType: 'sanity.action.document.publish',
                      draftId: `drafts.${id}`,
                      publishedId: id,
                    });
                    reportPublish(toast.push, null, new Date().toISOString());
                  } catch (err) {
                    toast.push({
                      id: toastId,
                      status: 'error',
                      title: 'It could not be published',
                      description: `Nothing was changed. Open the page and press Publish. (${err instanceof Error ? err.message : String(err)})`,
                      closable: true,
                    });
                  }
                }}
              />
            ),
            duration: 15000,
            closable: true,
          });
        } else {
          toast.push({
            id: toastId,
            status: 'success',
            title: `${verb} "${title}"`,
            description: (
              <KitToastBody>
                {archived
                  ? 'It is back on the website at the next website update.'
                  : 'It leaves the website at the next website update.'}
              </KitToastBody>
            ),
            duration: 10000,
            closable: true,
          });
        }
      } catch (err) {
        console.error('[archiveAction] archive failed', err);
        toast.push({ status: 'error', title: 'Could not do that. Please try again.' });
      } finally {
        setBusy(false);
        props.onComplete?.();
      }
    },
  } satisfies DocumentActionDescription;
};
archivePageActionWithPublish.displayName = 'ArchivePageWithPublishNow';
