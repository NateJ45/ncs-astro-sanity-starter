// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// The command palette
// =============================================================================
// Opened by the top bar's search box and by Ctrl K / Cmd K (caught before Sanity's
// own search sees the key; Sanity's search stays one row away as "Search all
// content..."). One input over a list of places to go, things to make, things to do
// and, from the second typed letter, documents found by name. The ranking, grouping
// and "recent" rules are pure and tested in src/lib/studio-palette.ts.
//
// It draws into document.body (a portal) above Sanity's layers, as a centered card
// on a wide screen and a full-screen sheet on a phone. Keys: up/down move, Enter
// runs, Escape closes, Tab stays in the box. Focus goes back to where it was.
// =============================================================================

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { useClient, useSchema, useWorkspace } from 'sanity';
import { useRouter } from 'sanity/router';
import { useToast } from '@sanity/ui/toast';
import { ArrowRightIcon } from '@sanity/icons/ArrowRight';
import { LaunchIcon } from '@sanity/icons/Launch';
import { LinkIcon } from '@sanity/icons/Link';
import { PublishIcon } from '@sanity/icons/Publish';
import { BoltIcon } from '@sanity/icons/Bolt';
import { BookIcon } from '@sanity/icons/Book';
import { EarthGlobeIcon } from '@sanity/icons/EarthGlobe';
import { HelpCircleIcon } from '@sanity/icons/HelpCircle';
import { SearchIcon } from '@sanity/icons/Search';
import { API_VERSION, TOUR_OPEN_EVENT } from '../../kit/shared';
import { studioTargetPath, type StudioTarget } from '../../../lib/studio-kit';
import { guideContents } from '../../../lib/guide-wiki';
import type { KitConfig } from '../../kit/types';
import {
  arrangePalette,
  canSearchDocs,
  createRows,
  dedupeDocs,
  docMatchPatterns,
  moveActive,
  parseRecents,
  pushRecent,
  type PaletteItem,
} from '../../../lib/studio-palette';
import { menuLinks, menuSettings, picturesOn, toolOf, ui } from '../../../lib/studio-interface';
import { useNewItems } from './BarMenus';
import { useStartLink } from './StartFrom';
import { deskPaneIcon, deskTypeIcon } from './deskIcons';
import { contentDocs, nameOf } from './shellData';
import { openShortcuts } from './ShortcutsSheet';
import { places, toolIcon, useWhere } from './Shell';
import { withMotion } from '../ui/screenMotion';
import { PAGE_PICTURE_CSS, PagePicture } from '../ui/PagePicture';
import { livePathFor } from '../editor/layout';

/** Fired by the top bar's search box to open the palette. */
export const PALETTE_OPEN_EVENT = 'ncs-studio-palette-open';

const RECENT_KEY = 'ncs-studio-palette-recent';

/** What running a row does. */
type Action =
  | { kind: 'go'; target: StudioTarget }
  | { kind: 'site' }
  | { kind: 'tour' }
  | { kind: 'shortcuts' }
  | { kind: 'sanity-search' }
  /** Press the open document's own Publish. */
  | { kind: 'publish' }
  | { kind: 'copy'; url: string }
  | { kind: 'view'; url: string };

type Row = PaletteItem<Action> & {
  Icon: ComponentType;
  /** The page on the website this row is about, for its picture and its link. */
  path?: string | null;
  /** One more plain sentence for the preview. */
  about?: string;
};

/** The open document's own Publish button, when it can be pressed (the top bar mirrors the same one). */
function openPublish(): HTMLButtonElement | null {
  const all = document.querySelectorAll<HTMLButtonElement>(
    '[data-testid="document-pane"] [data-testid="pane-footer"] button[data-testid^="action-publish"]',
  );
  // A tool kept in the background has no boxes on screen: skip its button.
  const here = [...all].reverse().find((b) => b.getClientRects().length > 0);
  return here && !here.disabled && here.getAttribute('data-disabled') !== 'true' ? here : null;
}

const siteLink = (path: string) => `${window.location.origin}${path}`;

interface FoundDoc {
  _id: string;
  _type: string;
  name?: string | null;
  slug?: { current?: string };
}

function readRecents(): string[] {
  try {
    return parseRecents(window.localStorage.getItem(RECENT_KEY));
  } catch {
    return [];
  }
}

export function CommandPalette({ guide }: { guide?: KitConfig['guide'] }) {
  const [open, setOpen] = useState(false);
  const returnTo = useRef<HTMLElement | null>(null);
  const skipReturn = useRef(false);

  const show = useCallback(() => {
    returnTo.current = document.activeElement as HTMLElement | null;
    skipReturn.current = false;
    setOpen(true);
  }, []);

  const close = useCallback((restore = true) => {
    skipReturn.current = !restore;
    setOpen(false);
  }, []);

  useEffect(() => {
    // Capture phase on window: we see Ctrl/Cmd K before Sanity's own handler does.
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        e.stopImmediatePropagation();
        show();
      }
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener(PALETTE_OPEN_EVENT, show);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener(PALETTE_OPEN_EVENT, show);
    };
  }, [show]);

  // Give focus back to where it was once the palette has gone.
  useEffect(() => {
    if (open) return;
    if (!skipReturn.current) returnTo.current?.focus?.();
  }, [open]);

  if (!open || typeof document === 'undefined') return null;
  return createPortal(<PaletteDialog onClose={close} guide={guide} />, document.body);
}

/**
 * What the highlighted row is, beside the list (wide screens). A page shows a picture of itself.
 * The buttons are for a mouse: the keyboard stays in the search box, where Enter and Shift Enter
 * do the same two things.
 */
function Preview({
  row,
  onCopy,
  onRun,
}: {
  row?: Row;
  onCopy: (url: string) => void;
  onRun: (row: Row) => void;
}) {
  // Arrowing quickly down the list should not load a page for every row passed.
  const [path, setPath] = useState<string | null>(null);
  const next = row?.path ?? null;
  useEffect(() => {
    const timer = window.setTimeout(() => setPath(next), 160);
    return () => window.clearTimeout(timer);
  }, [next]);
  if (!row) return <div className="ashp__preview" aria-hidden />;
  const Icon = row.Icon;
  return (
    <div className="ashp__preview" aria-hidden>
      <style>{PAGE_PICTURE_CSS}</style>
      {next && picturesOn() ? (
        <PagePicture
          path={path === next ? next : 'about:blank'}
          key={path === next ? next : 'wait'}
        />
      ) : (
        <span className="ashp__bigicon">
          <Icon />
        </span>
      )}
      <p className="ashp__pname">{row.label}</p>
      {row.about || row.hint ? <p className="ashp__pabout">{row.about ?? row.hint}</p> : null}
      <div className="ashp__pgo">
        <button type="button" tabIndex={-1} onClick={() => onRun(row)}>
          {row.section === 'Open now' ? 'Do it' : 'Open'}
        </button>
        {next && row.action.kind !== 'copy' ? (
          <button type="button" tabIndex={-1} onClick={() => onCopy(siteLink(next))}>
            Copy link
          </button>
        ) : null}
      </div>
    </div>
  );
}

function PaletteDialog({
  onClose,
  guide,
}: {
  onClose: (restore?: boolean) => void;
  guide?: KitConfig['guide'];
}) {
  const { tools, basePath } = useWorkspace();
  const schema = useSchema();
  const client = useClient({ apiVersion: API_VERSION });
  const router = useRouter();
  const startFrom = useStartLink();
  const toast = useToast();
  const { doc: openId } = useWhere();
  const [openRows, setOpenRows] = useState<Row[]>([]);
  const uid = useId().replace(/:/g, '');
  const listId = `ashp-list-${uid}`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [recents, setRecents] = useState<string[]>(readRecents);
  const [docs, setDocs] = useState<Row[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => inputRef.current?.focus(), []);

  const hasContent = tools.some((t) => t.name === 'structure');
  const makes = useNewItems();

  // The fixed rows: places, new things, actions. Built from what THIS person has.
  const items = useMemo<Row[]>(() => {
    const rows: Row[] = [];
    for (const tool of tools) {
      if (menuSettings().hidden.includes(tool.name)) continue;
      rows.push({
        id: `go:${tool.name}`,
        section: 'Go to',
        label: tool.title ?? tool.name,
        action: { kind: 'go', target: { tool: tool.name } },
        Icon: toolIcon(tool.name),
      });
    }
    if (hasContent) {
      for (const place of places()) {
        rows.push({
          id: `list:${place.pane}`,
          section: 'Go to',
          label: place.title,
          hint: 'In Content',
          keywords: 'content list',
          action: { kind: 'go', target: { pane: place.open } },
          Icon: deskPaneIcon(place.pane, place.type) as ComponentType,
        });
      }
      // "Add a page", "Add a post": what the New menu makes, in the words people type.
      const types = makes.filter((m) => m.type);
      const made = createRows<Action>(
        types.map((m) => ({ type: m.type as string, one: m.one, noun: m.label })),
        (type) => ({ kind: 'go', target: { create: type } }),
      );
      made.forEach((row, i) => rows.push({ ...row, Icon: types[i].Icon }));
    }
    // The rows the site wrote itself, in its menu and in New.
    const own = [
      ...menuLinks(menuSettings().groups).filter((l) => tools.some((t) => t.name === toolOf(l.to))),
      ...makes.flatMap((m) => (m.type ? [] : [{ title: m.label, to: m.to, icon: m.Icon }])),
    ];
    own.forEach((l, i) => {
      if (rows.some((r) => r.label === l.title)) return;
      rows.push({
        id: `own:${i}:${l.title}`,
        section: 'Go to',
        label: l.title,
        action: { kind: 'go', target: l.to },
        Icon: l.icon ?? ArrowRightIcon,
      });
    });
    // The site's own buttons on Home, findable by name.
    for (const a of ui().home?.actions ?? []) {
      rows.push({
        id: `action:${a.title}`,
        section: 'Do',
        label: a.title,
        hint: a.detail,
        action: { kind: 'go', target: a.target },
        Icon: a.icon ?? BoltIcon,
      });
    }
    // The Site Guide's pages (card 242), found by title, summary or heading.
    if (tools.some((t) => t.name === 'site-guide')) {
      for (const g of guide?.guides ?? []) {
        rows.push({
          id: `guide:${g.slug}`,
          section: 'Guides',
          label: g.title,
          hint: g.lead,
          keywords: guideContents(g)
            .map((h) => h.text)
            .join(' '),
          action: { kind: 'go', target: { tool: 'site-guide', guide: g.slug } },
          Icon: BookIcon,
        });
      }
    }
    rows.push(
      {
        id: 'do:site',
        section: 'Do',
        label: 'View the website',
        hint: 'Opens in a new tab',
        action: { kind: 'site' },
        Icon: EarthGlobeIcon,
      },
      {
        id: 'do:tour',
        section: 'Do',
        label: 'Take the tour',
        hint: 'A short walk around the Studio',
        keywords: 'help guide',
        action: { kind: 'tour' },
        Icon: HelpCircleIcon,
      },
      {
        id: 'do:shortcuts',
        section: 'Do',
        label: 'Keyboard shortcuts',
        hint: 'Keys that save time',
        keywords: 'keys hotkeys help',
        action: { kind: 'shortcuts' },
        Icon: BoltIcon,
      },
      {
        id: 'do:search',
        section: 'Do',
        label: 'Search all content\u2026',
        hint: 'Sanity\u2019s own search',
        action: { kind: 'sanity-search' },
        Icon: SearchIcon,
      },
    );
    return rows;
  }, [tools, hasContent, makes.length, guide]);

  // The document open behind the palette: publish it, copy its link, see it live.
  const [publishButton] = useState(openPublish);
  useEffect(() => {
    if (!openId || !hasContent) return;
    let live = true;
    client
      .fetch<FoundDoc[]>(`*[_id in $ids]{_id, _type, "name": ${nameOf()}, slug}`, {
        ids: [openId, `drafts.${openId}`],
      })
      .then((found) => {
        const doc = found.find((d) => d._id.startsWith('drafts.')) ?? found[0];
        const published = found.find((d) => !d._id.startsWith('drafts.'));
        if (!live || !doc) return;
        const name = String(doc.name ?? '').trim() || 'Untitled';
        const path = published ? livePathFor(published._type, published) : null;
        const rows: Row[] = [];
        if (publishButton)
          rows.push({
            id: 'open:publish',
            section: 'Open now',
            label: `Publish "${name}"`,
            keywords: 'live save go',
            about: 'Puts your changes on the website, the same as pressing Publish on the page.',
            action: { kind: 'publish' },
            Icon: PublishIcon,
            path,
          });
        if (path)
          rows.push(
            {
              id: 'open:copy',
              section: 'Open now',
              label: 'Copy its link',
              hint: path,
              keywords: 'share address url',
              action: { kind: 'copy', url: siteLink(path) },
              Icon: LinkIcon,
              path,
            },
            {
              id: 'open:view',
              section: 'Open now',
              label: 'See it on the website',
              hint: 'Opens in a new tab',
              keywords: 'view live page',
              action: { kind: 'view', url: siteLink(path) },
              Icon: LaunchIcon,
              path,
            },
          );
        setOpenRows(rows);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [openId, hasContent, client, publishButton]);

  // Documents: from the second letter, after a short pause, newest guess wins.
  useEffect(() => {
    if (!hasContent || !canSearchDocs(query)) {
      setDocs([]);
      setSearching(false);
      return;
    }
    let live = true;
    setSearching(true);
    const timer = window.setTimeout(() => {
      client
        .fetch<FoundDoc[]>(
          `*[${contentDocs()} && defined(${nameOf()}) && ${nameOf()} match $patterns][0...30]{_id, _type, "name": ${nameOf()}, slug}`,
          { patterns: docMatchPatterns(query) },
        )
        .then((found) => {
          if (!live) return;
          const onSite = new Map(
            (found ?? [])
              .filter((d) => !d._id.startsWith('drafts.'))
              .map((d) => [d._id, livePathFor(d._type, d)]),
          );
          setDocs(
            dedupeDocs(found ?? [], 8).map((d) => {
              const id = d._id.replace(/^drafts\./, '');
              return {
                id: `doc:${id}`,
                section: 'Documents',
                label: String(d.name ?? '').trim() || 'Untitled',
                hint: schema.get(d._type)?.title ?? d._type,
                action: { kind: 'go', target: { doc: id, type: d._type } },
                Icon: deskTypeIcon(d._type) as ComponentType,
                path: onSite.get(id) ?? null,
                about: onSite.has(id) ? undefined : 'Not on the website yet.',
              } satisfies Row;
            }),
          );
        })
        .catch(() => live && setDocs([]))
        .finally(() => live && setSearching(false));
    }, 200);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [query, client, schema, hasContent]);

  const groups = useMemo(
    () => arrangePalette<Action>([...openRows, ...items], query, recents, docs),
    [openRows, items, query, recents, docs],
  );
  // One flat list for the keyboard, in the order drawn. Ids repeat only across
  // Recent and its own section never (recents are removed from theirs).
  const flat = useMemo(() => groups.flatMap((g) => g.items as Row[]), [groups]);

  useEffect(() => setActive(0), [query, flat.length === 0]);
  useEffect(() => {
    document.getElementById(`ashp-opt-${uid}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, uid]);

  const copy = (url: string) => {
    onClose();
    navigator.clipboard.writeText(url).then(
      () => toast.push({ status: 'success', title: 'Link copied', description: url }),
      () =>
        toast.push({ status: 'info', title: 'Copy this link', description: url, duration: 20000 }),
    );
  };

  const run = (row: Row) => {
    const a = row.action;
    if (a.kind === 'publish') {
      onClose();
      window.setTimeout(() => openPublish()?.click(), 50);
      return;
    }
    if (a.kind === 'copy') return copy(a.url);
    if (a.kind === 'view') {
      window.open(a.url, '_blank', 'noopener');
      onClose();
      return;
    }
    if (!row.id.startsWith('doc:')) {
      const next = pushRecent(recents, row.id);
      setRecents(next);
      try {
        window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        /* storage blocked: the list just is not remembered */
      }
    }
    if (a.kind === 'sanity-search') {
      // Close first, then press Sanity's hidden search button once we are out of the way.
      onClose(false);
      window.setTimeout(() => {
        // On a phone the search icon opens this palette, so tell that handler to let this one click through.
        document.documentElement.dataset.ashSearchPass = '1';
        document.querySelector<HTMLButtonElement>('[data-testid="studio-search"]')?.click();
        delete document.documentElement.dataset.ashSearchPass;
      }, 50);
      return;
    }
    if (a.kind === 'site') {
      window.open(`${window.location.origin}/`, '_blank', 'noopener');
      onClose();
      return;
    }
    if (a.kind === 'shortcuts') {
      onClose(false);
      window.setTimeout(openShortcuts, 50);
      return;
    }
    if (a.kind === 'tour') {
      onClose(false);
      window.setTimeout(
        () => window.dispatchEvent(new CustomEvent(TOUR_OPEN_EVENT, { detail: {} })),
        50,
      );
      return;
    }
    if ('create' in a.target) {
      startFrom(a.target).onClick({ preventDefault: () => {} });
      onClose(false);
      return;
    }
    const target = a.target;
    withMotion(() => {
      router.navigateUrl({ path: studioTargetPath(basePath, target) });
      onClose(false);
    });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => moveActive(a, e.key === 'ArrowDown' ? 1 : -1, flat.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const row = flat[active];
      if (e.shiftKey && row?.path) copy(siteLink(row.path));
      else if (row) run(row);
    } else if (e.key === 'Tab') {
      // One control to tab between: keep focus in the box.
      e.preventDefault();
    }
  };

  let index = -1;
  const empty = flat.length === 0;
  return (
    <div
      className="ashp"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="ashp__card"
        role="dialog"
        aria-modal="true"
        aria-label="Search or jump to"
        onKeyDown={onKeyDown}
      >
        <div className="ashp__field">
          <span className="ashp__searchicon" aria-hidden>
            <SearchIcon />
          </span>
          <input
            ref={inputRef}
            className="ashp__input"
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={flat.length ? `ashp-opt-${uid}-${active}` : undefined}
            aria-label="Search or jump to"
            placeholder="Search or jump to…"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" className="ashp__close" onClick={() => onClose()}>
            Esc
          </button>
        </div>
        <div className="ashp__main">
          <div className="ashp__list" id={listId} role="listbox" aria-label="Results">
            {groups.map((g) => (
              <div key={g.title} role="group" aria-label={g.title} className="ashp__group">
                <div className="ashp__title" aria-hidden>
                  {g.title}
                </div>
                {(g.items as Row[]).map((row) => {
                  index += 1;
                  const i = index;
                  return (
                    <div
                      key={`${g.title}-${row.id}`}
                      id={`ashp-opt-${uid}-${i}`}
                      role="option"
                      aria-selected={i === active}
                      className="ashp__row"
                      data-active={i === active ? '' : undefined}
                      onMouseMove={() => i !== active && setActive(i)}
                      onClick={() => run(row)}
                    >
                      <span className="ashp__icon" aria-hidden>
                        <row.Icon />
                      </span>
                      <span className="ashp__label">{row.label}</span>
                      {row.hint ? <span className="ashp__hint">{row.hint}</span> : null}
                    </div>
                  );
                })}
              </div>
            ))}
            {empty ? (
              <div className="ashp__empty" role="status">
                {searching ? 'Looking\u2026' : `Nothing found for \u201C${query.trim()}\u201D.`}
              </div>
            ) : searching ? (
              <div className="ashp__empty ashp__empty--quiet" role="status">
                Looking through your pages and posts…
              </div>
            ) : null}
          </div>
          <Preview row={flat[active]} onCopy={copy} onRun={run} />
        </div>
        <div className="ashp__foot" aria-hidden>
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> move
          </span>
          <span>
            <kbd>Enter</kbd> open
          </span>
          {flat[active]?.path ? (
            <span>
              <kbd>Shift</kbd> <kbd>Enter</kbd> copy its link
            </span>
          ) : null}
          <span>
            <kbd>Esc</kbd> close
          </span>
        </div>
      </div>
    </div>
  );
}
