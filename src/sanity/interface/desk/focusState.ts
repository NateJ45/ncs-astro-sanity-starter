// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Which open documents have already been put in focus mode
// =============================================================================
// On a wide screen a document opened in Content takes the whole canvas once, when it
// opens (src/sanity/interface/editor/FocusBar.tsx). If the person then presses Sanity's own
// "Exit focus mode", it must stay out, even though Sanity may redraw the form. So the
// id is remembered here until the document leaves the address (deskFocus.tsx forgets
// it), and opening it again later focuses it again.
// =============================================================================
import { deskGroups, groupId } from '../../../lib/studio-desk-nav';

const focused = new Set<string>();

/** True the first time a document asks while it stays open; it is then remembered. */
export function claimAutoFocus(documentId: string): boolean {
  if (!documentId || focused.has(documentId)) return false;
  focused.add(documentId);
  return true;
}

/** Forget every remembered document that is no longer open in this address. */
export function forgetClosed(pathname: string): void {
  if (focused.size === 0) return;
  const open = new Set(
    (deskGroups(pathname) ?? []).map((g) => groupId(g).replace(/^drafts\./, '')),
  );
  for (const id of focused) if (!open.has(id.replace(/^drafts\./, ''))) focused.delete(id);
}

/** The address the Studio is on, hash-routed or not (the harness uses a hash). */
export function studioPathname(): string {
  if (typeof window === 'undefined') return '';
  const { hash, pathname } = window.location;
  return hash.startsWith('#/') ? hash.slice(1) : pathname;
}
