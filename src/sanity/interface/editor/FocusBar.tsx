// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// The focused editor's top bar: "< Posts / Spring news", status, Publish
// =============================================================================
// Drawn at the top of every document's form in Content (EditorLayout.tsx puts it
// above the editor header and the two columns). Three jobs:
//
//   1. Focus. On a wide screen a document that opens in Content goes into
//      Sanity's own focus mode once (the pane's onSetMaximizedPane, the same
//      thing the expand arrows at the top right do), so the list columns fold
//      away and the editor gets the whole canvas. A table row already opens it
//      that way (?mode=focus); this catches every other way in (Recently edited,
//      the command palette, a guide link). If the person presses "Exit focus
//      mode", it stays out (../desk/focusState.ts).
//   2. The way back. A breadcrumb link to the list it came from ("Posts"),
//      worked out from the address (src/lib/studio-desk-nav.ts). Going back
//      closes the document, which also leaves focus mode. Phones have Sanity's
//      own back arrow in the pane header, so the link shows on wide screens only.
//   3. Publish. A solid button at the top right, beside the status pill. It
//      presses Sanity's own Publish button in the footer of the same pane, so
//      everything wrapped around Publish (the slug redirect, "Updating the
//      website...", validation, the shortcut) runs exactly as before; it copies
//      that button's words and whether it can be pressed. The footer stays, with
//      its "..." menu. With no Publish in the footer (a document type that saves
//      as you type) the button is not drawn.
// Docs: docs/agent/studio-interface.md.
// =============================================================================
import { atScale } from '../ui/vars';
import { Component, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useWorkspace } from 'sanity';
import { useRouter } from 'sanity/router';
import { useDocumentPane, useDocumentTitle } from '../internals';
import { useMediaIndex } from '@sanity/ui';
import { ChevronLeftIcon } from '@sanity/icons/ChevronLeft';
import { PublishIcon } from '@sanity/icons/Publish';
import { KitScope } from '../../kit/ui';
import { StatusPill, docStatus } from '../ui/status';
import { backLinkFor, deskGroups, deskPath } from '../../../lib/studio-desk-nav';
import { claimAutoFocus, studioPathname } from '../desk/focusState';
import { publishHint } from '../../../lib/studio-editor-polish';
import type { TypeEditorLayout } from './layout';

const CSS = `
.fb{position:sticky;top:0;z-index:3;box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;min-height:60px;margin:0 0 14px;padding:8px 0 10px;border-bottom:1px solid var(--ui-rule);background:var(--si-ground);font-family:var(--ui-body);color:var(--ui-ink)}
.fb-trail{display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 260px;margin:0;font-size:15px}
.fb-back{flex:none;display:inline-flex;align-items:center;gap:2px;min-height:40px;padding:0 10px 0 4px;margin-left:-4px;border-radius:999px;color:var(--ui-heading);font-weight:650;text-decoration:none}
.fb-back svg{font-size:22px}
.fb-back:hover{background:var(--ui-paper);text-decoration:underline}
.fb-back:focus-visible,.fb-publish:focus-visible{outline:3px solid var(--ui-focus);outline-offset:2px}
.fb-sep{flex:none;color:var(--ui-muted)}
.fb-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--ui-display);font-weight:var(--ui-display-weight);font-size:20px;line-height:1.2;color:var(--ui-ink)}
.fb-go{display:flex;align-items:center;gap:10px;margin-left:auto}
.fb-publish{display:inline-flex;align-items:center;gap:6px;min-height:44px;min-width:112px;justify-content:center;padding:0 18px 0 14px;border:0;border-radius:var(--si-r-sm);background:var(--si-accent);color:var(--si-on-accent);font:650 15.5px/1 var(--ui-body);cursor:pointer;box-shadow:0 1px 2px rgba(0,0,0,.18)}
.fb-publish svg{font-size:22px}
.fb-publish:hover:not(:disabled){background:var(--si-accent-dark)}
.fb-publish:disabled{background:var(--si-soft);color:var(--si-muted);border:1px solid var(--si-rule);box-shadow:none;cursor:not-allowed}
.fb-hint{font-size:13.5px;line-height:1.3;color:var(--si-muted)}
@media (max-width:480px){.fb-hint{display:none}}
.fb-publish[data-pending]{visibility:hidden}
`;

/** Re-render when the address changes (the pane router does not always re-render us). */
function useStudioPath(): string {
  const [path, setPath] = useState(studioPathname);
  useEffect(() => {
    const read = () => setPath(studioPathname());
    window.addEventListener('popstate', read);
    window.addEventListener('hashchange', read);
    const id = window.setInterval(read, 800);
    return () => {
      window.removeEventListener('popstate', read);
      window.removeEventListener('hashchange', read);
      window.clearInterval(id);
    };
  }, []);
  return path;
}

interface FooterPublish {
  label: string;
  disabled: boolean;
}

/** The footer's Publish button in the same pane (Sanity's test id: action-publish...). */
function findFooterPublish(from: HTMLElement | null): HTMLButtonElement | null {
  const pane = from?.closest('[data-testid="document-pane"]');
  return (
    pane?.querySelector<HTMLButtonElement>(
      '[data-testid="pane-footer"] button[data-testid^="action-publish"]',
    ) ?? null
  );
}

/**
 * Copy the footer Publish button's words and state, watching it for changes. undefined
 * until the first look (so the button keeps its space and nothing jumps), null when the
 * pane has no Publish.
 */
function useFooterPublish(anchor: RefObject<HTMLElement | null>): FooterPublish | null | undefined {
  const [state, setState] = useState<FooterPublish | null | undefined>(undefined);
  useEffect(() => {
    let watched: Element | null = null;
    let mo: MutationObserver | null = null;
    let looks = 0;
    const read = () => {
      looks += 1;
      const btn = findFooterPublish(anchor.current);
      const footer = btn?.closest('[data-testid="pane-footer"]') ?? null;
      if (footer !== watched) {
        mo?.disconnect();
        watched = footer;
        if (footer) {
          mo = new MutationObserver(read);
          mo.observe(footer, {
            subtree: true,
            childList: true,
            attributes: true,
            characterData: true,
          });
        }
      }
      // The footer can draw a moment after the form: give it a few looks before saying "none".
      if (!btn && looks < 4) return;
      const next = btn
        ? {
            label: (btn.textContent ?? '').trim() || 'Publish',
            disabled: btn.disabled || btn.getAttribute('data-disabled') === 'true',
          }
        : null;
      setState((prev) =>
        prev && next && prev.label === next.label && prev.disabled === next.disabled
          ? prev
          : prev === next
            ? prev
            : next,
      );
    };
    read();
    const id = window.setInterval(read, 1000);
    return () => {
      window.clearInterval(id);
      mo?.disconnect();
    };
  }, [anchor]);
  return state;
}

interface FocusBarProps {
  schemaType: string;
  layout: TypeEditorLayout | null;
}

function FocusBarInner({ schemaType, layout }: FocusBarProps) {
  const pane = useDocumentPane();
  const { title } = useDocumentTitle();
  const wide = useMediaIndex() >= 3;
  const router = useRouter();
  const { basePath } = useWorkspace();
  const path = useStudioPath();
  const ref = useRef<HTMLElement>(null);
  const publish = useFooterPublish(ref);

  // 1. Focus mode, once per opening, on a wide screen in Content.
  const maximizedRef = useRef(pane.maximized);
  maximizedRef.current = pane.maximized;
  const { documentId, onSetMaximizedPane } = pane;
  useEffect(() => {
    if (!wide || !onSetMaximizedPane || !claimAutoFocus(documentId)) return;
    if (!maximizedRef.current) onSetMaximizedPane();
    // Only when a document opens (or the screen gets wide), never on every render.
  }, [documentId, wide]);

  // 2. The way back.
  const groups = deskGroups(path);
  const back = wide && groups ? backLinkFor(groups, pane.index, schemaType) : null;
  const backPath = back ? deskPath(basePath, back.groups) : '';
  // The real Studio is hash-routed (/studio/#/structure/...), like useStudioLink's links.
  const backHref =
    backPath && window.location.hash.startsWith('#/')
      ? `${window.location.pathname}#${backPath}`
      : backPath;

  // The status pill, from the same rule as the tables and the side card.
  const draft = pane.editState?.draft as Record<string, unknown> | null | undefined;
  const published = pane.editState?.published as Record<string, unknown> | null | undefined;
  const pick = (field?: string) =>
    field ? ((draft?.[field] ?? published?.[field]) as string | null | undefined) : undefined;
  const saved = Boolean(draft || published);
  const state = docStatus({
    published: Boolean(published),
    draft: Boolean(draft),
    publishAt: pick(layout?.publishAtField),
    endsAt: pick(layout?.endsAtField),
    // The published copy decides whether it is off the website.
    archivedPublished: published?.archived === true,
    archivedDraft: draft?.archived === true,
  });
  const publishAt = pick(layout?.publishAtField) ?? null;

  const name = title?.trim() || 'Untitled';
  // Only a real validation error says "Not ready"; nothing new says so calmly.
  const hasErrors = (pane.validation ?? []).some((m) => m.level === 'error');
  const hintCtx = { hasDraft: Boolean(draft), published: Boolean(published), hasErrors };
  const hint = publish ? publishHint(publish.label, publish.disabled, hintCtx) : null;
  // A phone's pane header already has Sanity's back arrow and the title: there the bar is
  // just the status and Publish, and nothing at all when it would have neither.
  if (!back && publish === null && !saved) return <span ref={ref} hidden />;

  return (
    <KitScope>
      <style>{atScale(CSS)}</style>
      <div
        ref={ref as RefObject<HTMLDivElement>}
        className="fb"
        data-si-focus-bar=""
        data-tour="editor-bar"
      >
        {back ? (
          <nav className="fb-trail" aria-label="Breadcrumb">
            <>
              <a
                className="fb-back"
                data-tour="editor-back"
                href={backHref}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey) return;
                  e.preventDefault();
                  router.navigateUrl({ path: backPath });
                }}
                title={`Back to ${back.label}`}
              >
                <ChevronLeftIcon aria-hidden />
                {back.label}
              </a>
              <span className="fb-sep" aria-hidden>
                /
              </span>
            </>
            <span className="fb-title" aria-current="page" title={name}>
              {name}
            </span>
          </nav>
        ) : null}
        <div className="fb-go">
          {saved ? (
            <span data-tour="editor-status" style={{ display: 'inline-flex' }}>
              <StatusPill state={state} scheduledAt={publishAt} />
            </span>
          ) : null}
          {hint ? (
            <span className="fb-hint" role="status">
              {hint}
            </span>
          ) : null}
          {publish !== null ? (
            <button
              type="button"
              className="fb-publish"
              data-tour="editor-publish"
              data-pending={publish === undefined ? '' : undefined}
              disabled={!publish || publish.disabled}
              onClick={() => findFooterPublish(ref.current)?.click()}
              title={
                publish?.disabled
                  ? (publishHint(publish.label, true, hintCtx) ?? 'Publishing...') +
                    (hasErrors && draft
                      ? '. See what needs fixing at the bottom of the page.'
                      : '.')
                  : state === 'scheduled'
                    ? 'Publish now. It is also set to go live by itself at the time shown.'
                    : 'Put these changes on the website'
              }
            >
              <PublishIcon aria-hidden />
              {publish?.label ?? 'Publish'}
            </button>
          ) : null}
        </div>
      </div>
    </KitScope>
  );
}

/** Outside a document pane (a dialog, a harness) the bar simply does not draw. */
class Quiet extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** The bar, only in Content (Presentation's side editor has its own frame). */
export function FocusBar(props: FocusBarProps) {
  if (deskGroups(studioPathname()) === null) return null;
  return (
    <Quiet>
      <FocusBarInner {...props} />
    </Quiet>
  );
}
