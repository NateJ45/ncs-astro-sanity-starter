// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care.
// =============================================================================
// usePasteLimits - a pasted section follows the same limits as "Add a section"
// =============================================================================
// Paste is Sanity's own, from the list's "..." menu or Ctrl/Cmd+V: it makes the new keys,
// checks the references and drops what the schema does not take. It knows nothing of
// `sections.allow`. Sanity hands a finished paste to the `onChange` the document pane gave
// it (`setDocumentMeta`), and to nothing else, so this gives it one that looks first: a
// paste the page is not offered stops there, with a message, and changes nothing.
//
// One page can have two lists (the page builder and an extra zone), so each list adds its
// own check to the document's set, and whichever registered last reads them all.
// =============================================================================

import { useEffect, useRef } from 'react';
import { useCopyPaste, type PatchEvent } from 'sanity';
import { useToast } from '@sanity/ui/toast';
import { fullNote, pasteRefusal, type PasteTarget } from '../../../lib/section-lists';
import { describeSection } from '../../../lib/section-picker';
import { useDocumentPane } from '../internals';

/** Says why not, or null when the paste may go in. */
type Check = (event: PatchEvent) => string | null;
const checks = new Map<string, Set<Check>>();

/** The pane and its clipboard, when this list is drawn inside one. */
function usePane() {
  try {
    const { documentId, documentType, schemaType, onChange } = useDocumentPane();
    const { setDocumentMeta } = useCopyPaste();
    return { documentId, documentType, schemaType, onChange, setDocumentMeta };
  } catch {
    return null;
  }
}

/** `nested`: the list is inside something else, so Sanity's paste path would not match it. */
export function usePasteLimits(target: PasteTarget, nested: boolean): void {
  const pane = usePane();
  const toast = useToast();
  const now = useRef({ target, toast });
  useEffect(() => {
    now.current = { target, toast };
  });

  const { documentId, documentType, schemaType, onChange, setDocumentMeta } = pane ?? {};
  useEffect(() => {
    if (nested || !documentId || !documentType || !schemaType || !onChange || !setDocumentMeta) {
      return undefined;
    }
    const check: Check = (event) => {
      const no = pasteRefusal(event.patches, now.current.target);
      if (!no) return null;
      if ('full' in no) return fullNote(no.full);
      return `Not allowed here: ${no.types.map((t) => describeSection(t).name).join(', ')}.`;
    };
    const mine = checks.get(documentId) ?? new Set<Check>();
    checks.set(documentId, mine.add(check));
    const guarded = (event: PatchEvent) => {
      for (const c of checks.get(documentId) ?? []) {
        const why = c(event);
        if (why) {
          now.current.toast.push({
            status: 'error',
            title: 'Nothing was pasted',
            description: why,
          });
          return;
        }
      }
      onChange(event);
    };
    // After the pane's own effect, which sets the plain one in the same pass.
    const id = window.setTimeout(
      () => setDocumentMeta({ documentId, documentType, schemaType, onChange: guarded }),
      0,
    );
    return () => {
      window.clearTimeout(id);
      mine.delete(check);
      if (mine.size === 0 && checks.get(documentId) === mine) checks.delete(documentId);
    };
  }, [nested, documentId, documentType, schemaType, onChange, setDocumentMeta]);
}
