// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useClient, useSchema } from 'sanity';
import { usePresentationNavigate, usePresentationParams } from 'sanity/presentation';
import { Box, Button, Card, Flex, Spinner, Stack, Text } from '@sanity/ui';
import { Menu, MenuButton, MenuDivider, MenuItem } from '@sanity/ui/menu';
import { useToast } from '@sanity/ui/toast';
import { AddIcon } from '@sanity/icons/Add';
import { ArchiveIcon } from '@sanity/icons/Archive';
import { CopyIcon } from '@sanity/icons/Copy';
import { EllipsisVerticalIcon } from '@sanity/icons/EllipsisVertical';
import { LaunchIcon } from '@sanity/icons/Launch';
import { RemoveCircleIcon } from '@sanity/icons/RemoveCircle';
import { RestoreIcon } from '@sanity/icons/Restore';
import { ShareIcon } from '@sanity/icons/Share';
import { SINGLETON_PREVIEW_PATHS } from '../../resolve';
import {
  addSectionToPage,
  duplicatePage,
  setPageArchived,
  setPageInMenu,
  type PageOpsClient,
} from '../../pageOps';
import { SECTION_HOST_TYPES } from '../../pageBuilderConfig';
import { sectionLabel } from '../../../lib/page-checks';
import { startNav, stepNav, toPreviewPath, type PendingNav } from '../../../lib/preview-navigation';
import {
  menuControl,
  menuPaths,
  readTopMenu,
  type PreviewMenuMode,
  type RawMenuSettings,
  type TopMenu,
} from '../../../lib/preview-menu';
import { sectionEditorOn, ui } from '../../../lib/studio-interface';
import { navigatorTab, pageLabel, type NavigatorTab } from '../../../lib/preview-outline';
import { SHARE_LINK_TTL_PHRASE, useShareDraftLink } from '../../components/shareDraftLink';
import { LiveDraftBridge } from '../../components/LiveDraftBridge';
import { PageOutline } from './PageOutline';
import { usePreviewStyles } from './preview.css';

// =============================================================================
// PreviewNavigator - the page list and the page outline beside the live preview
// =============================================================================
// Docked to the left of the Presentation tool (components.unstable_navigator).
// Click a page and the preview jumps there while the edit panel follows
// (Presentation resolves the URL through resolve.mainDocuments).
//
//  - Status dots: amber = published with unpublished edits, hollow = never
//    published. Answers "did my change go live?" at a glance.
//  - Grouping: "Main pages" (the built-in singletons, in site-nav order) and
//    "Custom pages" (`page` docs an editor created).
//  - A live-page link per published row.
//  - An "In menu" mark, with Add to menu / Remove from menu in the row's "..."
//    (src/lib/preview-menu.ts). Both write drafts: nothing changes until Publish.
//  - A "Copy share link" button per row: mints a one-hour link that shows the
//    CURRENT DRAFT of that page to someone with no Sanity login. See
//    ../../components/shareDraftLink.tsx for the handshake and why an hour is the ceiling.
//  - "New page": creates a fresh `page` DRAFT and opens it right here.
//  - A per-row "..." menu on custom pages (PORTS.md card 21):
//      Duplicate - copies the page into a NEW DRAFT at a free web address.
//      Archive / Restore - sets `archived` on both twins. Every live-site query
//      skips an archived page, but nothing is deleted, so Restore is complete.
//      Archived rows collect in a group at the bottom of the list.
//    Both verbs are ../pageOps.ts, shared with the publish-menu actions.
//  - Site settings pinned at the bottom.
//
// Saved sections (PORTS.md card 24): a collapsible group under the page list
// showing every `sectionPreset` document, each with an "add to the page you are
// looking at" button. It lives here because the page form's own "+ Add section"
// picker can only offer schema TYPES, never documents.
//
// The custom-page list LIVE-refreshes through client.listen, so a rename, a new
// page, or a publish shows up without reopening the tool.
//
// "This page" (off with `editor.sections: false`): a two-way switch at
// the top, "This page" and "All pages". This page is the open page's outline
// (./PageOutline.tsx: its sections as cards, click to open one, drag or
// the row menu to move, copy or remove, "+" to add); All pages is the list below,
// unchanged. The choice is remembered in localStorage. The toolbar's page switcher
// (./PreviewToolbar.tsx) sends its choice here (PREVIEW_GO_EVENT) so it
// uses the same bounce-aware navigation as a click on a row.
// =============================================================================

/** The toolbar's page switcher asks the page list to go to a page (detail: PreviewGoDetail). */
export const PREVIEW_GO_EVENT = 'ncs:preview-go';
export interface PreviewGoDetail {
  href: string;
  type: string;
  id: string;
}

const TAB_KEY = 'ncs.preview.navigatorTab';

const APIV = '2026-05-01';

/** How this site puts a page in its menu, or null when it cannot be done from here. */
function menuModeFor(schema: ReturnType<typeof useSchema>): PreviewMenuMode | null {
  const asked = ui().preview?.menu ?? 'list';
  if (asked === false) return null;
  const [type, field] =
    asked === 'switch' ? ['page', 'addToMainNav'] : ['siteSettings', 'navItems'];
  const t = schema.get(type) as { fields?: { name: string }[] } | undefined;
  return t?.fields?.some((f) => f.name === field) ? asked : null;
}

/**
 * Main pages in the order a visitor meets them: the site's own list (`preview.pages` in
 * studioInterface.config.ts), else every page with a fixed address (src/sanity/resolve.ts). The
 * doc id equals the type (the desk structure's singleton convention).
 */
function mainPages(): { type: string; label: string }[] {
  const all =
    ui().preview?.pages ??
    Object.keys(SINGLETON_PREVIEW_PATHS).map((type) => ({ type, label: pageLabel(type) }));
  return all.filter((p) => SINGLETON_PREVIEW_PATHS[p.type]);
}

// Live path per singleton (preview path minus the /preview prefix).
const livePathFor = (type: string) => {
  const href = SINGLETON_PREVIEW_PATHS[type];
  if (!href) return undefined;
  return href === '/preview' ? '/' : href.replace(/^\/preview/, '');
};

/** The list groups, in display order. Archived last: it is the drawer, not the
 *  desk. */
const GROUPS = ['Main pages', 'Custom pages', 'Archived'] as const;
type Group = (typeof GROUPS)[number];

export interface NavRow {
  id: string;
  type: string;
  label: string;
  href: string;
  liveHref?: string;
  /** Its address on the website, published or not. */
  address?: string;
  hasDraft: boolean;
  hasPublished: boolean;
  archived: boolean;
  group: Group;
  /** The page's own "Show in the top menu" switch (src/lib/preview-menu.ts). */
  switchedOn?: boolean;
}

/** One saved section (a `sectionPreset` document), ready to add to a page. */
interface PresetRow {
  id: string;
  title: string;
  sectionType: string;
  /** The first captured section (null when the saved section is empty). */
  section: Record<string, unknown> | null;
  /** Every section it holds, appended in order. One for a plain saved section. */
  sections: Record<string, unknown>[];
}

/** A raw sectionPreset document, as the list query returns it. */
interface PresetDoc {
  _id: string;
  title?: string;
  sectionType?: string;
  section?: unknown;
}

/** Past this many saved sections the list stops being scannable - say so. */
const PRESET_SOFT_CAP = 30;

// Collapse draft + published twins of one document into a single row's status.
function collapse<T extends { _id: string }>(
  docs: T[],
): Map<string, { doc: T; draft: boolean; published: boolean }> {
  const byId = new Map<string, { doc: T; draft: boolean; published: boolean }>();
  for (const d of docs) {
    const isDraft = d._id.startsWith('drafts.');
    const id = d._id.replace(/^drafts\./, '');
    const entry = byId.get(id) ?? { doc: d, draft: false, published: false };
    if (isDraft) {
      entry.draft = true;
      entry.doc = d; // the draft's field values are what the editor last typed
    } else {
      entry.published = true;
      if (!entry.draft) entry.doc = d;
    }
    byId.set(id, entry);
  }
  return byId;
}

export async function fetchRows(client: ReturnType<typeof useClient>): Promise<NavRow[]> {
  const main = mainPages();
  // Raw perspective on purpose: we need BOTH twins for the status dots.
  const singletonTypes = main.map((p) => p.type);
  const [singletons, pages] = await Promise.all([
    client.fetch<{ _id: string; _type: string }[]>('*[_type in $types]{ _id, _type }', {
      types: singletonTypes,
    }),
    client.fetch<
      {
        _id: string;
        _type: string;
        title?: string;
        slug?: { current?: string };
        archived?: boolean;
        addToMainNav?: boolean;
      }[]
    >('*[_type == "page"]{ _id, _type, title, slug, archived, addToMainNav }'),
  ]);

  const byType = new Map<string, { draft: boolean; published: boolean }>();
  for (const [, entry] of collapse(singletons)) {
    const t = entry.doc._type;
    const prev = byType.get(t) ?? { draft: false, published: false };
    byType.set(t, {
      draft: prev.draft || entry.draft,
      published: prev.published || entry.published,
    });
  }

  const rows: NavRow[] = main.map(({ type, label }) => ({
    id: type, // singleton doc id == type
    type,
    label,
    href: SINGLETON_PREVIEW_PATHS[type],
    liveHref: byType.get(type)?.published ? livePathFor(type) : undefined,
    address: livePathFor(type) ?? undefined,
    hasDraft: byType.get(type)?.draft ?? false,
    hasPublished: byType.get(type)?.published ?? false,
    archived: false,
    group: 'Main pages',
  }));

  for (const [id, { doc, draft, published }] of collapse(pages)) {
    const slug = doc.slug?.current;
    if (!slug) continue;
    const archived = doc.archived === true;
    rows.push({
      id,
      type: 'page',
      label: doc.title || slug,
      href: `/preview/${slug}`,
      // No live link for an archived page: it is not built any more.
      liveHref: published && !archived ? `/${slug}` : undefined,
      address: slug ? `/${slug}` : undefined,
      hasDraft: draft,
      hasPublished: published,
      archived,
      group: archived ? 'Archived' : 'Custom pages',
      switchedOn: doc.addToMainNav === true,
    });
  }
  return rows;
}

/** Site settings' menu, for the "In menu" mark. Both twins: the draft wins. */
async function fetchMenu(client: ReturnType<typeof useClient>): Promise<TopMenu> {
  const settings = await client.fetch<RawMenuSettings[]>(
    '*[_id in ["siteSettings", "drafts.siteSettings"]]{ _id, navItems }',
  );
  return readTopMenu(settings ?? []);
}

/**
 * Collapse the saved-section documents into rows, newest wording first (the
 * draft twin wins, same rule as the page list), sorted by name.
 */
function buildPresets(docs: PresetDoc[]): PresetRow[] {
  const rows: PresetRow[] = [];
  for (const [id, { doc }] of collapse(docs)) {
    // A saved section can hold several sections (a pattern, PORTS.md card
    // 109); every one of them is added, in order.
    const sections = (Array.isArray(doc.section) ? doc.section : []).filter(
      (s): s is Record<string, unknown> => Boolean(s) && typeof s === 'object' && !Array.isArray(s),
    );
    const section = sections[0] ?? null;
    const type =
      doc.sectionType || (section && typeof section._type === 'string' ? section._type : '');
    rows.push({
      id,
      title: doc.title || '(unnamed saved section)',
      sectionType: type,
      section,
      sections,
    });
  }
  rows.sort((a, b) => a.title.localeCompare(b.title));
  return rows;
}

/** Every saved section, whole: adding one to a page is a plain copy of it. */
async function fetchPresets(client: ReturnType<typeof useClient>): Promise<PresetRow[]> {
  const docs = await client.fetch<PresetDoc[]>(
    '*[_type == "sectionPreset"]{ _id, title, sectionType, section }',
  );
  return buildPresets(docs ?? []);
}

/** Amber = live page with unpublished edits; hollow = never published. */
function StatusDot({ row }: { row: NavRow }) {
  if (!row.hasDraft) return null;
  const unpublished = !row.hasPublished;
  return (
    <span
      title={unpublished ? 'Not published yet' : 'Has unpublished edits'}
      style={{
        flexShrink: 0,
        width: 8,
        height: 8,
        borderRadius: '50%',
        background: unpublished ? 'transparent' : 'var(--si-warn-fg)',
        border: unpublished ? '1.5px solid var(--si-muted)' : 'none',
      }}
    />
  );
}

export function PreviewNavigator() {
  usePreviewStyles();
  const client = useClient({ apiVersion: APIV });
  const navigate = usePresentationNavigate();
  const params = usePresentationParams();
  const [rows, setRows] = useState<NavRow[] | null>(null);
  const [presets, setPresets] = useState<PresetRow[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const toast = useToast();
  const { share, sharing } = useShareDraftLink();

  const schema = useSchema();
  const [menu, setMenu] = useState<TopMenu | null>(null);
  const menuMode = menuModeFor(schema);
  const menuMax = ui().preview?.menuMax ?? 6;

  const refetch = useCallback(() => {
    fetchRows(client)
      .then(setRows)
      .catch(() => setRows([]));
    fetchPresets(client)
      .then(setPresets)
      .catch(() => setPresets([]));
    if (menuMode) {
      fetchMenu(client)
        .then(setMenu)
        .catch(() => setMenu(null));
    }
  }, [client, menuMode]);

  useEffect(() => {
    refetch();
    // Live refresh: any page or saved-section mutation (rename, publish, new
    // page, a section just saved) triggers a refetch after a short settle.
    // visibility:'query' waits until it is actually queryable.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sub = client
      .listen(
        '*[_type in ["page", "sectionPreset", "siteSettings"]]',
        {},
        { visibility: 'query', events: ['mutation'] },
      )
      .subscribe(() => {
        clearTimeout(timer);
        timer = setTimeout(refetch, 800);
      });
    return () => {
      clearTimeout(timer);
      sub.unsubscribe();
    };
  }, [client, refetch]);

  // params.preview is the iframe's current URL. It is NORMALISED TO A PATH,
  // not merely stripped of its query: on a deployed Studio the host stores it
  // as an absolute url, and every comparison below (the bounce machine and the
  // row highlight) is against a root-relative row href. See toPreviewPath.
  //
  // The trailing slash comes off too. With trailingSlash 'always'
  // the frame reports "/preview/" and "/preview/about/" while the row hrefs are
  // "/preview" and "/preview/about", so nothing ever matched: no row lit up,
  // and `currentRow` stayed null, which meant LiveDraftBridge never mounted and
  // instant text fell back to the slower listen path (3 to 5 seconds per edit).
  const current = toPreviewPath(params.preview).replace(/(.)\/+$/, '$1');

  // BOUNCE-AWARE navigation (ported from presacademy 2026-08-28, editor
  // feedback). Clicking a page took two clicks every time: the panel changed,
  // the iframe did not, the panel bounced back, and the second click worked. The
  // whole rule set, and the host sources it was read out of, live in
  // ../../lib/preview-navigation.ts; this is only the timer and the navigate
  // call. It replaces an older sticky retry that re-issued navigate() with the
  // SAME href, which left params.preview where it already was and so never
  // re-ran the host effect that posts to the iframe at all.
  //
  // `pending` also drives the row highlight, and because it now survives the
  // bounce the list stays put instead of flickering back and forth.
  const [pending, setPending] = useState<PendingNav | null>(null);
  const go = useCallback(
    (href: string, type: string, id: string) => {
      // The updater form hands over the intent still in flight, if any - a
      // second click inside a second supersedes it, and startNav remembers
      // where it was heading so stepNav can re-issue this click when that
      // predecessor lands (the swallowed-click fix, 2026-08-29).
      setPending((prev) => startNav(href, type, id, current, Date.now(), prev?.href));
      navigate(href, { type, id });
    },
    [navigate, current],
  );
  useEffect(() => {
    if (!pending) return undefined;
    const step = () => {
      const next = stepNav(pending, current, Date.now());
      if (next.action === 'settle') {
        setPending(null);
        return;
      }
      if (next.action === 'retry' && next.pending) {
        setPending(next.pending);
        navigate(next.pending.href, { type: next.pending.type, id: next.pending.id });
        return;
      }
      // Identity is the signal: stepNav hands back the same object when nothing
      // moved, which is what keeps this effect from re-running itself forever.
      if (next.pending !== pending) setPending(next.pending);
    };
    step();
    // The window has to close on its own: params.preview can sit still for the
    // whole of it, and a stale `pending` would pin the row highlight.
    const timer = setInterval(step, 400);
    return () => clearInterval(timer);
  }, [pending, current, navigate]);

  // The toolbar's page switcher: take its choice and go there the same way a row
  // click does (cancelling the event tells the toolbar it was handled).
  useEffect(() => {
    const onGo = (e: Event) => {
      const detail = (e as CustomEvent<PreviewGoDetail>).detail;
      if (!detail?.href) return;
      e.preventDefault();
      go(detail.href, detail.type, detail.id);
    };
    window.addEventListener(PREVIEW_GO_EVENT, onGo);
    return () => window.removeEventListener(PREVIEW_GO_EVENT, onGo);
  }, [go]);

  // "New page": create an empty DRAFT (so nothing half-made ever publishes
  // itself) and open it in the edit panel right here.
  const createPage = useCallback(async () => {
    setCreating(true);
    try {
      const id = crypto.randomUUID();
      await client.create({ _id: `drafts.${id}`, _type: 'page' });
      navigate(current || '/preview', { type: 'page', id });
      refetch();
    } finally {
      setCreating(false);
    }
  }, [client, navigate, current, refetch]);

  // ---------------------------------------------------------------------------
  // Duplicate / Archive / Restore (PORTS.md card 21)
  // ---------------------------------------------------------------------------
  // The logic is ../pageOps.ts, shared with the publish-menu actions, so the
  // same click does the same thing from either surface. Everything here is the
  // reporting: a busy row, a toast, and a refetch.
  const duplicateRow = useCallback(
    async (row: NavRow) => {
      setBusyId(row.id);
      try {
        const newId = await duplicatePage(
          client as unknown as PageOpsClient,
          row.type,
          row.id,
          row.label,
        );
        refetch();
        navigate(current || '/preview', { type: row.type, id: newId });
        toast.push({
          status: 'success',
          title: `Copied "${row.label}"`,
          description: 'The copy is a draft. Change what you need, then Publish it.',
          duration: 8000,
        });
      } catch (err) {
        console.error('[navigator] duplicate failed', err);
        toast.push({ status: 'error', title: 'Could not copy that page. Please try again.' });
      } finally {
        setBusyId(null);
      }
    },
    [client, current, navigate, refetch, toast],
  );

  const archiveRow = useCallback(
    async (row: NavRow, archived: boolean) => {
      setBusyId(row.id);
      try {
        await setPageArchived(client as unknown as PageOpsClient, row.id, archived);
        refetch();
        toast.push({
          status: 'success',
          title: archived ? `Archived "${row.label}"` : `Restored "${row.label}"`,
          description: archived
            ? 'It is off the site and kept here. Publish to make that live.'
            : 'It is back on the site. Publish to make that live.',
          duration: 8000,
        });
      } catch (err) {
        console.error('[navigator] archive failed', err);
        toast.push({ status: 'error', title: 'Could not do that. Please try again.' });
      } finally {
        setBusyId(null);
      }
    },
    [client, refetch, toast],
  );

  // ---- Add to menu / Remove from menu (src/lib/preview-menu.ts) ----
  const changeMenu = useCallback(
    async (row: NavRow, add: boolean) => {
      setBusyId(row.id);
      try {
        if (!menuMode) return;
        const changed = await setPageInMenu(
          client as unknown as PageOpsClient,
          { id: row.id, label: row.label, switchedOn: row.switchedOn === true },
          add,
          menuMode,
          menu ? menuPaths(menu, { id: row.id, address: row.address }) : undefined,
        );
        refetch();
        const names = changed.map((c) => (c === 'page' ? `"${row.label}"` : 'Site settings'));
        toast.push({
          status: 'success',
          title: add
            ? `"${row.label}" is in the top menu`
            : `"${row.label}" is out of the top menu`,
          description: `Publish ${names.join(' and ')} to make that live.`,
          duration: 8000,
        });
      } catch (err) {
        console.error('[navigator] menu change failed', err);
        toast.push({ status: 'error', title: 'Could not change the menu. Please try again.' });
      } finally {
        setBusyId(null);
      }
    },
    [client, menu, menuMode, refetch, toast],
  );

  const grouped = useMemo(() => {
    if (!rows) return null;
    return GROUPS.map((g) => ({ title: g, rows: rows.filter((r) => r.group === g) })).filter(
      (g) => g.rows.length > 0,
    );
  }, [rows]);

  // ---------------------------------------------------------------------------
  // Saved sections (PORTS.md card 24)
  // ---------------------------------------------------------------------------
  // The "+ Add section" picker inside a page can only offer schema TYPES, so a
  // saved section (a `sectionPreset` DOCUMENT) has no way in there. This panel
  // already knows which page the preview is on, so it is the one place that can
  // say "add this to the page you are looking at".
  const [presetsOpen, setPresetsOpen] = useState(false);

  // Which page the preview is showing, as a row. `pending` wins so a click and
  // an immediate "Add" land on the same page. An exact href match first; the
  // endsWith fallback is the same one the row highlight uses.
  const currentRow = useMemo(() => {
    if (!rows) return null;
    const href = pending?.href ?? current;
    if (!href) return null;
    return rows.find((r) => r.href === href) ?? rows.find((r) => href.endsWith(r.href)) ?? null;
  }, [rows, pending, current]);

  // The page-builder array on the page in view, or undefined when that page has
  // none (a settings-shaped singleton, say). Undefined disables the button.
  const currentField =
    currentRow && sectionEditorOn() ? SECTION_HOST_TYPES[currentRow.type] : undefined;

  // "This page" or "All pages" (see the header comment).
  const [storedTab, setStoredTab] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(TAB_KEY);
    } catch {
      return null;
    }
  });
  const tab = navigatorTab(storedTab, Boolean(currentField));
  const chooseTab = useCallback((next: NavigatorTab) => {
    setStoredTab(next);
    try {
      window.localStorage.setItem(TAB_KEY, next);
    } catch {
      // Private windows can refuse storage; the choice then lasts until a reload.
    }
  }, []);

  const addPreset = useCallback(
    async (preset: PresetRow) => {
      if (!currentRow || !currentField || !preset.section) return;
      setBusyId(preset.id);
      try {
        // One at a time, in order: each call appends to the end, so the
        // pattern lands on the page in the order it was saved.
        for (const section of preset.sections) {
          await addSectionToPage(
            client as unknown as PageOpsClient,
            currentRow.id,
            currentField,
            section,
          );
        }
        refetch();
        toast.push({
          status: 'success',
          title: `Added "${preset.title}" to ${currentRow.label}`,
          description: 'It is at the bottom of the page. Drag it where you want it, then Publish.',
          duration: 8000,
        });
      } catch (err) {
        console.error('[navigator] add preset failed', err);
        toast.push({
          status: 'error',
          title: 'Could not add that saved section. Please try again.',
        });
      } finally {
        setBusyId(null);
      }
    },
    [client, currentRow, currentField, refetch, toast],
  );

  return (
    <Flex direction="column" style={{ height: '100%' }}>
      {/* KEYSTROKE-INSTANT PREVIEW. Renders nothing. It lives here
          because this panel is the one place inside Presentation that already
          knows WHICH page the preview is showing, and it is always mounted
          alongside the preview iframe it posts into. See ./LiveDraftBridge.tsx
          for what it sends and src/lib/preview-live-draft.ts for the contract. */}
      {currentRow && (
        <LiveDraftBridge
          key={currentRow.id}
          documentId={currentRow.id}
          documentType={currentRow.type}
        />
      )}
      <Box paddingX={3} paddingTop={3}>
        <div
          className="apn-tabs"
          role="tablist"
          aria-label="What the side panel shows"
          data-tour="preview-tabs"
        >
          <button
            type="button"
            role="tab"
            className="apn-tab"
            aria-selected={tab === 'page'}
            onClick={() => chooseTab('page')}
          >
            This page
          </button>
          <button
            type="button"
            role="tab"
            className="apn-tab"
            aria-selected={tab === 'pages'}
            onClick={() => chooseTab('pages')}
          >
            All pages
          </button>
        </div>
      </Box>
      <Box
        flex={1}
        padding={3}
        style={{ overflowY: 'auto', display: tab === 'page' ? 'block' : 'none' }}
        role="tabpanel"
        aria-label="This page"
      >
        {tab === 'page' &&
          (currentRow && currentField ? (
            <PageOutline
              key={currentRow.id}
              docId={currentRow.id}
              docType={currentRow.type}
              field={currentField}
              pageLabel={currentRow.label}
            />
          ) : (
            <Stack gap={3}>
              <p className="apo-note">
                {rows === null
                  ? 'Loading this page...'
                  : currentRow
                    ? `${currentRow.label} is not built from sections. Change it in the editor on the right, or click words on the page.`
                    : 'This page is not built from sections. Change it in the editor on the right, or click words on the page.'}
              </p>
              <Button mode="ghost" text="See all pages" onClick={() => chooseTab('pages')} />
            </Stack>
          ))}
      </Box>
      <Box
        flex={1}
        padding={3}
        style={{ overflowY: 'auto', display: tab === 'pages' ? 'block' : 'none' }}
        role="tabpanel"
        aria-label="All pages"
      >
        <Stack gap={4}>
          {grouped === null ? (
            <Flex align="center" gap={2} padding={2}>
              <Spinner muted />
              <Text size={1} muted>
                Loading
              </Text>
            </Flex>
          ) : (
            grouped.map((group) => (
              <Stack key={group.title} gap={2}>
                <Text size={1} weight="semibold" muted style={{ textTransform: 'uppercase' }}>
                  {group.title}
                </Text>
                <Stack gap={1}>
                  {group.rows.map((r) => {
                    const active = pending ? pending.href === r.href : current === r.href;
                    const inMenu =
                      menuMode && menu && r.type === 'page' && !r.archived
                        ? menuControl(
                            menuMode,
                            menu,
                            { id: r.id, switchedOn: r.switchedOn === true, address: r.address },
                            menuMax,
                          )
                        : null;
                    return (
                      <Flex key={r.id} align="center" gap={1}>
                        <Card
                          as="button"
                          flex={1}
                          padding={2}
                          radius={2}
                          tone={active ? 'primary' : 'default'}
                          pressed={active}
                          style={{
                            cursor: 'pointer',
                            textAlign: 'left',
                            minWidth: 0,
                            // Archived rows stay readable but visibly set aside.
                            opacity: r.archived ? 0.6 : 1,
                          }}
                          onClick={() => {
                            go(r.href, r.type, r.id);
                            // A page built from sections opens on its outline.
                            if (SECTION_HOST_TYPES[r.type]) chooseTab('page');
                          }}
                        >
                          <Flex align="center" gap={2}>
                            <Text
                              size={1}
                              weight={active ? 'semibold' : 'regular'}
                              textOverflow="ellipsis"
                              style={{ flex: 1, minWidth: 0 }}
                            >
                              {r.label}
                            </Text>
                            {inMenu?.inMenu && (
                              <Text size={0} muted style={{ flex: 'none', whiteSpace: 'nowrap' }}>
                                In menu
                              </Text>
                            )}
                            <StatusDot row={r} />
                          </Flex>
                        </Card>
                        {/* Outside the row button for the same reason as the
                            live link below: no nested interactive elements. */}
                        <Button
                          mode="bleed"
                          padding={2}
                          icon={ShareIcon}
                          disabled={sharing}
                          onClick={() => void share(r.href, r.label)}
                          title={`Copy a link that shows this page's draft to someone without a Sanity login. ${SHARE_LINK_TTL_PHRASE}`}
                          aria-label={`Copy a draft share link for ${r.label}`}
                        />
                        {r.liveHref && (
                          /* Outside the row button: a button may not nest a
                             link. Opens the REAL page in a new tab. */
                          <Button
                            as="a"
                            href={r.liveHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            mode="bleed"
                            padding={2}
                            icon={LaunchIcon}
                            title={`Open the live page (${r.liveHref})`}
                            aria-label={`Open the live page for ${r.label}`}
                          />
                        )}
                        {/* Page verbs. Only custom pages: a singleton is
                            one-per-site, so copying or archiving one would
                            leave the site with a route and no document. */}
                        {r.type === 'page' && (
                          <MenuButton
                            id={`page-ops-${r.id}`}
                            button={
                              <Button
                                mode="bleed"
                                padding={2}
                                icon={EllipsisVerticalIcon}
                                disabled={busyId === r.id}
                                title="Copy this page, archive it, or change the top menu"
                                aria-label={`More actions for ${r.label}`}
                              />
                            }
                            menu={
                              <Menu>
                                <MenuItem
                                  icon={CopyIcon}
                                  text="Duplicate"
                                  onClick={() => void duplicateRow(r)}
                                />
                                {inMenu && (
                                  <>
                                    <MenuDivider />
                                    <MenuItem
                                      icon={inMenu.inMenu ? RemoveCircleIcon : AddIcon}
                                      text={inMenu.inMenu ? 'Remove from menu' : 'Add to menu'}
                                      disabled={Boolean(inMenu.blocked)}
                                      title={inMenu.blocked}
                                      onClick={() => void changeMenu(r, !inMenu.inMenu)}
                                    />
                                    {inMenu.blocked && (
                                      <Box paddingX={3} paddingBottom={2} style={{ maxWidth: 240 }}>
                                        <Text size={0} muted>
                                          {inMenu.blocked}
                                        </Text>
                                      </Box>
                                    )}
                                    <MenuDivider />
                                  </>
                                )}
                                {r.archived ? (
                                  <MenuItem
                                    icon={RestoreIcon}
                                    text="Restore"
                                    tone="positive"
                                    onClick={() => void archiveRow(r, false)}
                                  />
                                ) : (
                                  <MenuItem
                                    icon={ArchiveIcon}
                                    text="Archive"
                                    tone="caution"
                                    onClick={() => void archiveRow(r, true)}
                                  />
                                )}
                              </Menu>
                            }
                            popover={{ portal: true, placement: 'bottom-end' }}
                          />
                        )}
                      </Flex>
                    );
                  })}
                </Stack>
              </Stack>
            ))
          )}
          <Button
            icon={AddIcon}
            text="New page"
            mode="ghost"
            tone="primary"
            disabled={creating}
            onClick={() => void createPage()}
          />

          {/* Saved sections - closed by default, so the page list stays the
              thing this panel is about. */}
          <Stack gap={2}>
            <Button
              mode="bleed"
              padding={2}
              justify="flex-start"
              onClick={() => setPresetsOpen((v) => !v)}
              text={`${presetsOpen ? '▾' : '▸'} Saved sections${
                presets?.length ? ` (${presets.length})` : ''
              }`}
              aria-expanded={presetsOpen}
              title="Sections you kept from another page, ready to add to this one."
            />
            {presetsOpen && (
              <Stack gap={2}>
                {!presets || presets.length === 0 ? (
                  <Text size={1} muted>
                    None yet. Open a page, then use "Save a section as preset..." in its publish
                    menu to keep one here.
                  </Text>
                ) : (
                  <>
                    {presets.length > PRESET_SOFT_CAP && (
                      <Text size={1} muted>
                        That is a lot of saved sections. Deleting the ones nobody uses makes this
                        list findable again.
                      </Text>
                    )}
                    {!currentField && (
                      <Text size={1} muted>
                        {currentRow
                          ? 'This page does not build itself from sections, so a saved section cannot go on it.'
                          : 'Open a page first, then add one to it.'}
                      </Text>
                    )}
                    {presets.map((p) => (
                      <Flex key={p.id} align="center" gap={1}>
                        <Card
                          as="button"
                          flex={1}
                          padding={2}
                          radius={2}
                          style={{ cursor: 'pointer', textAlign: 'left', minWidth: 0 }}
                          onClick={() =>
                            navigate(current || '/preview', { type: 'sectionPreset', id: p.id })
                          }
                          title={`Open "${p.title}" to change it`}
                        >
                          <Stack gap={1}>
                            <Text size={1} textOverflow="ellipsis">
                              {p.title}
                            </Text>
                            {p.sections.length > 1 ? (
                              <Text size={0} muted textOverflow="ellipsis">
                                {`Pattern of ${p.sections.length} sections`}
                              </Text>
                            ) : (
                              p.sectionType && (
                                <Text size={0} muted textOverflow="ellipsis">
                                  {sectionLabel(p.sectionType)}
                                </Text>
                              )
                            )}
                          </Stack>
                        </Card>
                        <Button
                          mode="ghost"
                          padding={2}
                          icon={AddIcon}
                          disabled={!currentField || !p.section || busyId === p.id}
                          title={
                            !p.section
                              ? 'This saved section is empty. Open it and put a section in it.'
                              : currentField
                                ? `Add "${p.title}" to ${currentRow?.label}`
                                : 'Open a page first, then add it.'
                          }
                          aria-label={
                            currentField
                              ? `Add ${p.title} to ${currentRow?.label}`
                              : `Add ${p.title}`
                          }
                          onClick={() => void addPreset(p)}
                        />
                      </Flex>
                    ))}
                  </>
                )}
              </Stack>
            )}
          </Stack>
        </Stack>
      </Box>
      {/* Pinned under the page list so "edit the settings" never needs a trip
          back to the Structure tool. */}
      <Box padding={3} style={{ borderTop: '1px solid var(--si-rule)' }}>
        <Stack gap={1}>
          <Card
            as="button"
            padding={2}
            radius={2}
            style={{ cursor: 'pointer', textAlign: 'left', width: '100%' }}
            onClick={() =>
              navigate(current || '/preview', { type: 'siteSettings', id: 'siteSettings' })
            }
          >
            <Text size={1}>Site settings</Text>
          </Card>
        </Stack>
      </Box>
    </Flex>
  );
}
