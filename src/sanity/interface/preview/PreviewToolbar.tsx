// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// PreviewToolbar - the bar above the live preview
// =============================================================================
// Registered as the Presentation tool's `unstable_header` in sanity.config.ts, in
// place of Sanity's row of small unlabeled icons. Left to right:
//
//   [page list]  [Page: Home v]   ...   [Desktop | Phone]  [Edit mode o]  [reload]  [Open on the website]
//
//   - The page list button shows or hides the left panel (Sanity's own toggle).
//   - The page switcher opens a menu of the site's pages. Choosing one goes
//     through the page list's own bounce-aware navigation when the list is there
//     (PREVIEW_GO_EVENT), so it never takes two clicks; Sanity's navigate otherwise.
//   - Desktop / Phone is Sanity's own viewport switch. Phone draws a real 390px
//     phone in a simple frame, centred, scrolling inside the frame (preview.css.ts
//     section 4; this bar marks the preview panel with the viewport for it).
//   - Edit mode is Sanity's own overlay toggle, as a labelled switch. Its state is
//     read from Presentation's machine, the same value Sanity's switch reads.
//   - Reload runs exactly what Sanity's reload button ran (onRefresh, then a hard
//     reload as the fallback), so the preview's refresh rules are unchanged.
//   - Open on the website opens the page's live address in a new tab, or says the
//     page is not on the website yet.
//
// Sanity's address box and its share-access menu are not offered: the page
// switcher replaces the first, and each page's "Copy share link" in the page list
// replaces the second.
// =============================================================================

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useClient } from 'sanity';
import {
  usePresentationNavigate,
  usePresentationParams,
  type PreviewHeaderProps,
} from 'sanity/presentation';
import { Menu, MenuButton, MenuDivider, MenuItem } from '@sanity/ui/menu';
import { ChevronDownIcon } from '@sanity/icons/ChevronDown';
import { DesktopIcon } from '@sanity/icons/Desktop';
import { LaunchIcon } from '@sanity/icons/Launch';
import { MenuIcon } from '@sanity/icons/Menu';
import { MobileDeviceIcon } from '@sanity/icons/MobileDevice';
import { RefreshIcon } from '@sanity/icons/Refresh';
import { toPreviewPath } from '../../../lib/preview-navigation';
import { withTrailingSlash } from '../../../lib/href';
import { fetchRows, PREVIEW_GO_EVENT, type NavRow, type PreviewGoDetail } from './PreviewNavigator';
import { usePreviewStyles } from './preview.css';

const APIV = '2026-05-01';

/** The slice of Presentation's machine this bar reads. */
interface MachineLike {
  getSnapshot: () => { context?: { visualEditingOverlaysEnabled?: boolean } } | undefined;
  subscribe: (cb: () => void) => { unsubscribe: () => void };
  send: (event: { type: string }) => void;
}

/** Edit mode on or off, kept in step with Presentation's machine. */
function useOverlaysEnabled(ref: unknown): boolean {
  const machine = ref as MachineLike | undefined;
  const subscribe = useCallback(
    (cb: () => void) => {
      if (!machine?.subscribe) return () => {};
      const sub = machine.subscribe(cb);
      return () => sub.unsubscribe();
    },
    [machine],
  );
  const read = () => Boolean(machine?.getSnapshot?.()?.context?.visualEditingOverlaysEnabled);
  return useSyncExternalStore(subscribe, read, read);
}

/** The page the preview shows, as a path without the trailing slash ("/preview/about"). */
const normal = (href: string | undefined) => toPreviewPath(href).replace(/(.)\/+$/, '$1');

export function PreviewToolbar(props: PreviewHeaderProps) {
  usePreviewStyles();
  const {
    viewport,
    setViewport,
    toggleOverlay,
    toggleNavigator,
    navigatorEnabled,
    onRefresh,
    iframeRef,
    presentationRef,
    previewUrl,
    targetOrigin,
  } = props;
  const client = useClient({ apiVersion: APIV });
  const navigate = usePresentationNavigate();
  const params = usePresentationParams(false);
  const editOn = useOverlaysEnabled(presentationRef);
  const barRef = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState<NavRow[] | null>(null);
  const [reloading, setReloading] = useState(false);

  // Mark the preview panel with the viewport, for the phone frame's CSS.
  useLayoutEffect(() => {
    const panel = barRef.current?.closest<HTMLElement>('#presentation-narrow-panel-preview');
    if (!panel) return undefined;
    panel.setAttribute('data-si-viewport', viewport);
    return () => panel.removeAttribute('data-si-viewport');
  }, [viewport]);

  const loadPages = useCallback(() => {
    fetchRows(client)
      .then(setRows)
      .catch(() => setRows((prev) => prev ?? []));
  }, [client]);
  useEffect(loadPages, [loadPages]);

  const current = normal(params?.preview ?? previewUrl);
  const currentRow = useMemo(
    () =>
      rows?.find((r) => r.href === current) ??
      rows?.find((r) => current.endsWith(r.href) && r.href !== '/preview') ??
      null,
    [rows, current],
  );
  const pageName = currentRow?.label ?? (current === '/preview' ? 'Home' : 'This page');

  const goTo = useCallback(
    (row: NavRow) => {
      const detail: PreviewGoDetail = { href: row.href, type: row.type, id: row.id };
      const event = new CustomEvent(PREVIEW_GO_EVENT, { detail, cancelable: true });
      // The page list takes it when it is there (it cancels the event); otherwise go directly.
      if (window.dispatchEvent(event)) navigate(row.href, { type: row.type, id: row.id });
    },
    [navigate],
  );

  const reload = useCallback(() => {
    setReloading(true);
    window.setTimeout(() => setReloading(false), 900);
    // Exactly Sanity's own reload button: ask the page to refresh, else reload the frame.
    onRefresh(() => {
      const frame = iframeRef.current;
      if (!frame) return;
      (presentationRef as unknown as MachineLike).send({ type: 'iframe reload' });
      frame.src = new URL(previewUrl || '/', targetOrigin).toString();
    });
  }, [onRefresh, iframeRef, presentationRef, previewUrl, targetOrigin]);

  const main = (rows ?? []).filter((r) => r.group === 'Main pages');
  const custom = (rows ?? []).filter((r) => r.group === 'Custom pages');
  // The live address: the page list's, or for a page it does not list (a post, say)
  // the preview address without /preview.
  const livePath = currentRow
    ? currentRow.liveHref
    : current.startsWith('/preview')
      ? current.replace(/^\/preview/, '') || '/'
      : undefined;
  const liveHref = livePath ? withTrailingSlash(livePath) : undefined;

  return (
    <ToolbarView
      barRef={barRef}
      toggleNavigator={toggleNavigator}
      navigatorEnabled={navigatorEnabled}
      pageName={pageName}
      main={main}
      custom={custom}
      currentId={currentRow?.id}
      onOpenMenu={loadPages}
      onGo={goTo}
      viewport={viewport}
      setViewport={setViewport}
      editOn={editOn}
      toggleOverlay={toggleOverlay}
      onReload={reload}
      reloading={reloading}
      loaded={rows !== null}
      liveHref={liveHref}
    />
  );
}

export interface ToolbarViewProps {
  barRef?: React.Ref<HTMLDivElement>;
  toggleNavigator?: () => void;
  navigatorEnabled: boolean;
  pageName: string;
  main: NavRow[];
  custom: NavRow[];
  currentId?: string;
  onOpenMenu: () => void;
  onGo: (row: NavRow) => void;
  viewport: 'desktop' | 'mobile';
  setViewport: (mode: 'desktop' | 'mobile') => void;
  editOn: boolean;
  toggleOverlay: () => void;
  onReload: () => void;
  reloading: boolean;
  /** False until the page list has loaded (the Open button waits for it). */
  loaded: boolean;
  liveHref?: string;
}

/** The bar itself, from props only (so it can be drawn and checked on its own). */
export function ToolbarView(props: ToolbarViewProps) {
  usePreviewStyles();
  const {
    barRef,
    toggleNavigator,
    navigatorEnabled,
    pageName,
    main,
    custom,
    currentId,
    viewport,
    setViewport,
    editOn,
    toggleOverlay,
    reloading,
    liveHref,
  } = props;
  return (
    <div className="apt" ref={barRef}>
      <div className="apt-bar">
        <div className="apt-group">
          {toggleNavigator && (
            <button
              type="button"
              className="apt-icon"
              aria-pressed={navigatorEnabled}
              onClick={toggleNavigator}
              aria-label={navigatorEnabled ? 'Hide the side panel' : 'Show the side panel'}
              title={navigatorEnabled ? 'Hide the side panel' : 'Show the side panel'}
            >
              <MenuIcon aria-hidden />
            </button>
          )}
          <MenuButton
            id="apt-pages"
            onOpen={props.onOpenMenu}
            button={
              <button
                type="button"
                className="apt-page"
                data-tour="preview-page"
                aria-label={`Page: ${pageName}. Choose another page`}
              >
                <span className="apt-page__label">Page</span>
                <span className="apt-page__name">{pageName}</span>
                <ChevronDownIcon aria-hidden />
              </button>
            }
            menu={
              <Menu style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                {main.map((r) => (
                  <MenuItem
                    key={r.id}
                    text={r.label}
                    pressed={r.id === currentId}
                    onClick={() => props.onGo(r)}
                  />
                ))}
                {custom.length > 0 && <MenuDivider />}
                {custom.map((r) => (
                  <MenuItem
                    key={r.id}
                    text={r.label}
                    pressed={r.id === currentId}
                    onClick={() => props.onGo(r)}
                  />
                ))}
              </Menu>
            }
            popover={{ portal: true, placement: 'bottom-start' }}
          />
        </div>
        <span className="apt-grow" />
        <div className="apt-group apt-group--end">
          <span className="apt-seg" role="group" aria-label="Preview size" data-tour="preview-size">
            <button
              type="button"
              className="apt-seg__btn"
              aria-pressed={viewport === 'desktop'}
              onClick={() => setViewport('desktop')}
              title="Show the page as it looks on a computer"
            >
              <DesktopIcon aria-hidden />
              <span className="apt-seg__words">Desktop</span>
            </button>
            <button
              type="button"
              className="apt-seg__btn"
              aria-pressed={viewport === 'mobile'}
              onClick={() => setViewport('mobile')}
              title="Show the page as it looks on a phone"
            >
              <MobileDeviceIcon aria-hidden />
              <span className="apt-seg__words">Phone</span>
            </button>
          </span>
          <label
            className="apt-edit"
            data-tour="preview-edit"
            data-on={editOn}
            title={
              editOn
                ? 'Edit mode is on: click words on the page to change them'
                : 'Edit mode is off: the page works like the website'
            }
          >
            <input type="checkbox" role="switch" checked={editOn} onChange={toggleOverlay} />
            <span className="apt-switch" aria-hidden />
            <span className="apt-edit__words">Edit mode</span>
          </label>
          <button
            type="button"
            className="apt-icon"
            onClick={props.onReload}
            aria-label="Reload the preview"
            title="Reload the preview"
          >
            <RefreshIcon aria-hidden className={reloading ? 'apt-busy' : undefined} />
          </button>
          {!props.loaded ? null : liveHref ? (
            <a
              className="apt-open"
              data-tour="preview-open"
              href={liveHref}
              target="_blank"
              rel="noopener noreferrer"
              title={`Open ${pageName} on the website in a new tab`}
            >
              <LaunchIcon aria-hidden />
              <span className="apt-open__words">Open on the website</span>
            </a>
          ) : (
            <span
              className="apt-open"
              data-tour="preview-open"
              aria-disabled="true"
              title="This page is not on the website yet. Publish it first."
            >
              <LaunchIcon aria-hidden />
              <span className="apt-open__words">Not on the website yet</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
