// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// "Take off the website": keep the words, remove the published copy
// =============================================================================
// Sanity's own Unpublish returns nothing while the Studio is on its "Drafts" view
// (selectedPerspective === 'drafts', in structureTool), so a published post had no way to come
// off the website and be kept. This document action does it:
//
//   - shown when a published copy exists, on every type except one-of-a-kind pages and pages
//     (a page keeps Archive, archiveAction.tsx, which does the same job);
//   - asks first, in plain words;
//   - the Actions API `sanity.action.document.unpublish` (the same call Sanity's own Unpublish
//     makes): the published copy goes, the words stay as a draft;
//   - then a toast with Undo (publish it again, as it was: planUndoUnpublish) and the
//     "Updating the website..." note (publishWatch.tsx, kind 'remove').
//
// The rules (canTakeOff, takeOffRequest, planUndoUnpublish) are in src/lib/studio-editor-polish.ts
// and are unit tested. withUndoUnpublish (actionWrappers.tsx) still wraps Sanity's own Unpublish
// for any view where it does show; this action stands in everywhere it does not.
// =============================================================================

import { useState } from 'react';
import { useClient, type DocumentActionComponent, type DocumentActionDescription } from 'sanity';
import { useToast } from '@sanity/ui/toast';
import { EyeClosedIcon } from '@sanity/icons/EyeClosed';
import { canTakeOff, planUndoUnpublish, takeOffRequest } from '../../../lib/studio-editor-polish';
import { publishedId } from '../../../lib/studio-trash';
import { API_VERSION } from '../../kit/shared';
import { KitToastBody } from '../../kit/ui';
import { ui } from '../../../lib/studio-interface';
import { addressFor, offerUndo, runPlan, type Doc } from './actionWrappers';
import { cancelPublishWatch, reportPublish } from './publishWatch';

const errText = (err: unknown) => (err instanceof Error ? err.message : String(err));

export function makeTakeOffAction(singletons: ReadonlySet<string>): DocumentActionComponent {
  const TakeOffAction: DocumentActionComponent = (props) => {
    const client = useClient({ apiVersion: API_VERSION });
    const toast = useToast();
    const [stage, setStage] = useState<'idle' | 'confirm' | 'busy'>('idle');

    if (
      !canTakeOff(props.type, Boolean(props.published), {
        singletons,
        pageTypes: new Set(ui().pageTypes ?? ['page']),
        liveEdit: Boolean((props as { liveEdit?: boolean }).liveEdit),
      })
    ) {
      return null;
    }

    const pub = publishedId(props.id);
    const published = props.published as Doc;
    const hadDraft = Boolean(props.draft);
    const toastId = `si-undo-unpublish-${pub}`;

    const takeOff = async () => {
      setStage('busy');
      try {
        await client.action(takeOffRequest(pub));
        cancelPublishWatch(pub);
        const at = new Date().toISOString();
        reportPublish(toast.push, null, at, { id: pub, kind: 'remove' });
        offerUndo(
          toast.push,
          toastId,
          'Taken off the website',
          'Your words are kept as a draft.',
          'Undo',
          async () => {
            await runPlan(client, planUndoUnpublish(pub, published, hadDraft));
            toast.push({
              id: toastId,
              status: 'success',
              title: 'Back on the website',
              description: <KitToastBody>It is published again, as it was.</KitToastBody>,
              duration: 8000,
              closable: true,
            });
            reportPublish(toast.push, addressFor(props.type, published), undefined, {
              id: pub,
              rev: `undo-${Date.now()}`,
            });
          },
          'It could not be put back',
        );
        props.onComplete();
      } catch (err) {
        toast.push({
          status: 'error',
          title: 'It could not be taken off the website',
          description: `Nothing was changed. Please try again. (${errText(err)})`,
          closable: true,
        });
      } finally {
        setStage('idle');
      }
    };

    return {
      label: stage === 'busy' ? 'Taking it off...' : 'Take off the website',
      icon: EyeClosedIcon,
      tone: 'caution',
      disabled: stage === 'busy',
      title: 'Visitors stop seeing this, and your words stay here as a draft.',
      onHandle: () => setStage('confirm'),
      dialog:
        stage === 'confirm'
          ? {
              type: 'confirm',
              tone: 'caution',
              message:
                'Take this off the website? Visitors will stop seeing it in a few minutes. Your words are kept as a draft, and you can publish it again any time.',
              confirmButtonText: 'Yes, take it off',
              cancelButtonText: 'No, leave it',
              onCancel: () => setStage('idle'),
              onConfirm: () => void takeOff(),
            }
          : null,
    } satisfies DocumentActionDescription;
  };
  TakeOffAction.displayName = 'TakeOffTheWebsite';
  return TakeOffAction;
}
