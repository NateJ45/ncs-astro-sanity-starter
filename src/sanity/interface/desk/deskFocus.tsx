// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Content without the thin columns
// =============================================================================
// A small plugin, beside the shell, that makes Content move like a CMS: one
// short list of collections (the sidebar), the table filling the rest, and an open
// document taking the whole canvas. It does three things, all only on a wide
// screen (Sanity's own media index 3, the same rule that shows the sidebar):
//
//   - moves a thin desk address on to something useful: bare Content to the
//     overview (ContentOverview.tsx), a folder on its own ("journal") to its main
//     table ("journal;journalEntry"). Old links keep working; they just land further in.
//     The rules are src/lib/studio-desk-nav.ts (unit tested).
//   - adds focus.css.ts, which hides the root list and a folder list beside its
//     table, because the sidebar and the table's header say the same thing.
//   - forgets which documents were put in focus mode once they close
//     (focusState.ts), so reopening one focuses it again.
//
// Phones are untouched: Sanity shows one pane at a time and Back steps up a list.
// Docs: docs/agent/studio-interface.md.
// =============================================================================
import { useEffect } from 'react';
import { definePlugin, useSchema, useWorkspace, type LayoutProps } from 'sanity';
import { useRouter, useRouterState } from 'sanity/router';
import { useMediaIndex } from '@sanity/ui';
import {
  deskGroups,
  deskPath,
  deskRedirect,
  unknownPaneRedirect,
} from '../../../lib/studio-desk-nav';
import { forgetClosed, studioPathname } from './focusState';
import { FOCUS_CSS } from './focus.css';
import { atScale } from '../ui/vars';

function DeskFocusLayout(props: LayoutProps) {
  const wide = useMediaIndex() >= 3;
  const router = useRouter();
  // Re-render on every move, so the address below is the current one.
  useRouterState();
  const { basePath } = useWorkspace();
  const schema = useSchema();
  const path = studioPathname();
  forgetClosed(path);

  useEffect(() => {
    const groups = deskGroups(path);
    if (!groups) return;
    // An address Content does not know ("#/structure/staff") goes to the overview, on every
    // screen: otherwise Sanity shows its bare folder list.
    const lost = unknownPaneRedirect(groups, (name) => Boolean(schema.get(name)));
    if (lost) {
      router.navigateUrl({ path: deskPath(basePath, lost), replace: true });
      return;
    }
    if (!wide) return;
    const next = deskRedirect(groups);
    if (next) router.navigateUrl({ path: deskPath(basePath, next), replace: true });
  }, [wide, path, basePath, router, schema]);

  return (
    <>
      <style>{atScale(FOCUS_CSS)}</style>
      {props.renderDefault(props)}
    </>
  );
}

export const studioDeskFocus = definePlugin({
  name: 'ncs-studio-desk-focus',
  studio: { components: { layout: DeskFocusLayout } },
});
