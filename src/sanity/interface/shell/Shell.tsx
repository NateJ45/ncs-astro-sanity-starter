// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care (a site's menu is set in src/sanity/studioInterface.config.ts)
// =============================================================================
// The Studio's frame: a menu on the left, a quiet top bar
// =============================================================================
// PORTS.md card 241. Four pieces, all through Sanity's own component hooks:
//
//   - layout:   wraps Sanity's whole Studio in a row, the menu on the left. It is
//               plain HTML styled by shell.css.ts, so its type and spacing are ours.
//   - toolMenu: on a wide screen the menu lists the tools, so Sanity's tab row draws
//               nothing. In Sanity's phone drawer the same groups are drawn.
//   - navbar:   the top bar. Wide: where you are (with "Content / Pages" crumbs), a
//               search box, Sanity's own icons, then New and the account menu
//               (BarMenus.tsx). Phone: Sanity's row, the bell, + and the avatar.
//   - tools:    Home draws home/Home.tsx in place of the kit's, unless the site's
//               config keeps the kit's own (home.arrangement: 'kit').
//
// What it lists comes from the workspace's tools (the kit's staff view and the People
// tool already filter them, so a Helper sees only theirs), the site's desk
// (desk/readDesk.ts) and the site's config. A tool no group names goes under "More".
//
// "Wide" is Sanity's own rule for showing its tool tabs (media index 3 and up), so the
// menu and the phone drawer never both show and never both hide.
// Docs: docs/agent/studio-interface.md.
// =============================================================================

import {
  createContext,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type MouseEvent,
  type ReactNode,
} from 'react';
import {
  definePlugin,
  useColorSchemeValue,
  useWorkspace,
  type LayoutProps,
  type NavbarProps,
  type Tool,
  type ToolMenuProps,
} from 'sanity';
import { useRouterState } from 'sanity/router';
import { previewFieldKey } from '../../../lib/studio-phone-preview';
import { ThemeProvider, useMediaIndex } from '@sanity/ui';
import type { RootTheme } from '@sanity/ui/theme';
import { ActivityIcon } from '@sanity/icons/Activity';
import { BarChartIcon } from '@sanity/icons/BarChart';
import { BoltIcon } from '@sanity/icons/Bolt';
import { CalendarIcon } from '@sanity/icons/Calendar';
import { CodeIcon } from '@sanity/icons/Code';
import { DocumentIcon } from '@sanity/icons/Document';
import { DocumentsIcon } from '@sanity/icons/Documents';
import { EnvelopeIcon } from '@sanity/icons/Envelope';
import { EyeOpenIcon } from '@sanity/icons/EyeOpen';
import { HelpCircleIcon } from '@sanity/icons/HelpCircle';
import { HomeIcon } from '@sanity/icons/Home';
import { ImagesIcon } from '@sanity/icons/Images';
import { EarthGlobeIcon } from '@sanity/icons/EarthGlobe';
import { LaunchIcon } from '@sanity/icons/Launch';
import { SearchIcon } from '@sanity/icons/Search';
import { ChevronDownIcon } from '@sanity/icons/ChevronDown';
import { DoubleChevronLeftIcon } from '@sanity/icons/DoubleChevronLeft';
import { DoubleChevronRightIcon } from '@sanity/icons/DoubleChevronRight';
import { UsersIcon } from '@sanity/icons/Users';
import { useStudioLink } from '../../kit/shared';
import { cx } from '../ui/cx';
import { todayLine } from '../../../lib/studio-home';
import { deskPaneIcon, deskTypeIcon } from './deskIcons';
import { contentPlaces, placeFor, type Place } from '../../../lib/studio-places';
import {
  DEFAULT_HINTS,
  groupTools,
  homeSettings,
  interfaceOn,
  menuLinks,
  menuSettings,
  nameLines,
  ui,
  type MenuLink,
} from '../../../lib/studio-interface';
import { atScale, interfaceVars } from '../ui/vars';
import { useDeskModel, type DeskResolver } from '../desk/readDesk';
import {
  deskGroups,
  getDeskModel,
  groupId,
  parseIntentGroup,
  tableForType,
} from '../../../lib/studio-desk-nav';
import { studioPathname } from '../desk/focusState';
import {
  useContentCounts,
  useDocTitle,
  useDraftCount,
  useNewMessages,
  useRecentDocs,
  type RecentDoc,
} from './shellData';
import brand from '../../../../brand/brand.config.json';
import { SHELL_CSS } from './shell.css';
import { CommandPalette, PALETTE_OPEN_EVENT } from './CommandPalette';
import { PublishMoment } from './PublishMoment';
import { ONE_LOOK_CSS } from './oneLook.css';
import { ScreenMotion, useOpeningTitle, usePlaces, useResumeLink } from '../ui/screenMotion';
import type { Places } from '../../../lib/studio-motion';
import { StartFrom, useStartLink } from './StartFrom';
import { AccountMenu, NewMenu, NotificationBell } from './BarMenus';
import { makeHome } from '../home/Home';
import type { KitConfig } from '../../kit/types';
import { ShortcutsSheet, openShortcuts } from './ShortcutsSheet';

// -----------------------------------------------------------------------------
// Icons and hints (a site adds its own: menu.icons, menu.hints)
// -----------------------------------------------------------------------------

/** One line icon per tool. A tool not listed falls back to a page icon. */
const TOOL_ICONS: Record<string, ComponentType> = {
  home: HomeIcon,
  'quick-update': BoltIcon,
  structure: DocumentsIcon,
  presentation: EyeOpenIcon,
  media: ImagesIcon,
  messages: EnvelopeIcon,
  rsvps: CalendarIcon,
  checkup: ActivityIcon,
  report: BarChartIcon,
  people: UsersIcon,
  'site-guide': HelpCircleIcon,
  vision: CodeIcon,
};

export const toolIcon = (name: string): ComponentType =>
  ui().menu?.icons?.[name] ?? TOOL_ICONS[name] ?? DocumentIcon;
/** One line on what each tool is for: the hover hint. */
const toolHint = (name: string): string | undefined =>
  ui().menu?.hints?.[name] ?? DEFAULT_HINTS[name];

/** Content's lists for this site, from its desk or its config. */
export const places = () => contentPlaces(getDeskModel(), ui().menu?.listItems);

/** The lists the site put in its groups by name ({ pane } links), as places. */
const linkPlaces = () =>
  menuLinks(menuSettings().groups).flatMap((l) =>
    'pane' in l.to ? contentPlaces(getDeskModel(), [{ pane: l.to.pane, title: l.title }]) : [],
  );

/** Sanity draws its tool tabs in the top bar from media index 3; so does the rail. */
function useWide() {
  return useMediaIndex() >= 3;
}

/** Where the site lives, for "View the website": the address the Studio is open on. */
function siteHome(): string {
  return typeof window === 'undefined' ? '/' : `${window.location.origin}/`;
}

/** Today's date, refreshed once a minute so it turns over at midnight. */
function useToday() {
  const [today, setToday] = useState(() => todayLine(new Date()));
  useEffect(() => {
    const id = window.setInterval(() => setToday(todayLine(new Date())), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return today;
}

/** The open tool and, inside Content, the open desk list (read from the address). */
export function useWhere() {
  const state = useRouterState() as { tool?: string } | undefined;
  const groups = deskGroups(studioPathname()) ?? [];
  // A document opened by intent ("__edit__<id>,type=page": a New button, the New menu) is the
  // only step: its list is its type's table, so the crumbs say "Pages", not "Content".
  const intent = parseIntentGroup(groups[0]);
  const table = intent ? tableForType(intent.type) : null;
  const ids = table ?? groups.map(groupId);
  // The open document is the last step of a Content address ("journal;abc123,view=preview").
  const last = !intent && groups.length > 1 ? groupId(groups[groups.length - 1]) : '';
  return {
    tool: state?.tool,
    /** The first pane of the address. */
    pane: ids[0] as string | undefined,
    // A list the site put in the menu by name wins over its place under Content.
    place: placeFor(ids, linkPlaces()) ?? placeFor(ids, places()),
    ids,
    doc: last || intent?.id || undefined,
    /** Opened by intent: no list before it in the address, so it may have no title yet. */
    intent: Boolean(table),
  };
}

// -----------------------------------------------------------------------------
// Collapsing the rail (wide screens): icons only, remembered per browser, Ctrl/Cmd+\ toggles
// -----------------------------------------------------------------------------

const COLLAPSE_KEY = 'ncs-studio-rail-collapsed';
const CollapsedContext = createContext(false);

function useCollapseState(): [boolean, () => void] {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      const kept = window.localStorage.getItem(COLLAPSE_KEY);
      return kept === null ? menuSettings().startCollapsed : kept === '1';
    } catch {
      return menuSettings().startCollapsed;
    }
  });
  const toggle = useCallback(() => {
    setCollapsed((c) => {
      try {
        window.localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1');
      } catch {
        /* private mode: still toggles for this visit */
      }
      return !c;
    });
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === '\\') {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle]);
  return [collapsed, toggle];
}

// -----------------------------------------------------------------------------
// The list (in the rail on a wide screen, in Sanity's drawer on a phone)
// -----------------------------------------------------------------------------

function NavItem({
  href,
  onClick,
  current,
  Icon,
  sub,
  external,
  hint,
  badge,
  trail,
  tour,
  children,
}: {
  hint?: string;
  /** A tour anchor (data-tour) so a Studio tour can point at this link. */
  tour?: string;
  /** A count beside the label; 0 or null draws nothing. */
  badge?: { count: number | null; label: string; tone?: 'alert' | 'quiet' };
  /** Small text at the right edge (a time, for Recently edited). */
  trail?: string;
  href: string;
  onClick?: (e: MouseEvent) => void;
  current?: boolean;
  Icon?: ComponentType;
  sub?: boolean;
  external?: boolean;
  children: ReactNode;
}) {
  // Collapsed, the label is hidden visually, so the hover hint leads with it.
  const collapsed = useContext(CollapsedContext);
  const label = typeof children === 'string' ? children : undefined;
  const tip = collapsed && label ? (hint ? `${label}: ${hint}` : label) : hint;
  return (
    <a
      href={href}
      onClick={onClick}
      className={sub ? 'ash-item ash-item--sub' : 'ash-item'}
      aria-current={current ? 'page' : undefined}
      data-tour={tour}
      title={tip}
      {...(external ? { target: '_blank', rel: 'noopener' } : {})}
    >
      {Icon ? (
        <span className="ash-item__icon" aria-hidden>
          <Icon />
        </span>
      ) : null}
      <span className="ash-item__label">{children}</span>
      {badge && badge.count ? (
        <span
          className={`ash-badge ash-badge--${badge.tone ?? 'quiet'}`}
          aria-label={`${badge.count} ${badge.label}`}
          title={`${badge.count} ${badge.label}`}
        >
          {badge.count > 99 ? '99+' : badge.count}
        </span>
      ) : null}
      {trail ? (
        <span className="ash-item__time" aria-hidden>
          {trail}
        </span>
      ) : null}
      {external ? (
        <span className="ash-item__trail" aria-hidden>
          <LaunchIcon />
        </span>
      ) : null}
    </a>
  );
}

function ToolList({
  tools,
  onNavigate,
  variant,
  places: visited,
}: {
  tools: Tool[];
  /** Where this person last was in each tool (the rail only; a phone starts at the front). */
  places?: Places;
  onNavigate?: () => void;
  variant: 'rail' | 'drawer';
}) {
  const linkTo = useStudioLink();
  const resume = useResumeLink(visited);
  const where = useWhere();
  const drafts = useDraftCount();
  const messages = useNewMessages(tools.some((t) => t.name === 'messages'));
  const menu = menuSettings();
  const named = linkPlaces();
  // A list with a row of its own is not repeated under Content.
  const lists = places().filter((p) => !named.some((n) => n.pane === p.pane));
  const counts = useContentCounts(
    Object.fromEntries([...named, ...lists].flatMap((p) => (p.type ? [[p.pane, p.type]] : []))),
  );
  const badges: Record<string, NonNullable<Parameters<typeof NavItem>[0]['badge']>> = {
    structure: {
      count: drafts,
      label: drafts === 1 ? 'change not published yet' : 'changes not published yet',
    },
    messages: {
      count: messages,
      label: messages === 1 ? 'new message' : 'new messages',
      tone: 'alert',
    },
  };
  const startFrom = useStartLink();
  const onDoc = (id: string) =>
    where.tool === 'structure' && (where.doc === id || where.ids.includes(id));
  const onOwnDoc = menuLinks(menu.groups).some((l) => 'doc' in l.to && onDoc(l.to.doc));
  const go = (link: ReturnType<typeof linkTo>) => (e: MouseEvent) => {
    link.onClick(e);
    onNavigate?.();
  };

  const listLink = (item: Place, sub: boolean, Own?: ComponentType, own?: string) => {
    // Straight to the folder's table, not the folder's own thin list (studio-places.ts).
    const link = linkTo({ pane: item.open });
    const count = counts?.[item.pane];
    return (
      <NavItem
        key={item.pane}
        sub={sub}
        Icon={sub ? undefined : (Own ?? (deskPaneIcon(item.pane, item.type) as ComponentType))}
        href={link.href}
        onClick={go(link)}
        // One row is current: a document with a row of its own wins over the list it is in.
        current={where.tool === 'structure' && where.place?.pane === item.pane && !onOwnDoc}
        trail={count ? String(count.total) : undefined}
        hint={
          count
            ? `${count.total} on the website${count.drafts ? `, ${count.drafts} waiting to publish` : ''}`
            : own
        }
        badge={{ count: count?.drafts ?? null, label: 'waiting to publish' }}
      >
        {item.title}
      </NavItem>
    );
  };
  const listLinks = (sub: boolean) => lists.map((item) => listLink(item, sub));

  /** A row the site wrote itself: a list, a document, a field, something new, or a tool. */
  const ownLink = (row: MenuLink) => {
    const { to, title, icon, hint } = row;
    if ('pane' in to) {
      const item = named.find((p) => p.pane === to.pane);
      return item ? listLink(item, false, icon, hint) : null;
    }
    const link = startFrom(to);
    return (
      <NavItem
        key={title}
        href={link.href}
        onClick={go(link)}
        current={'doc' in to ? onDoc(to.doc) : 'tool' in to && where.tool === to.tool}
        Icon={
          icon ??
          ('tool' in to
            ? toolIcon(to.tool)
            : (deskTypeIcon('doc' in to ? (to.type ?? to.doc) : to.create) as ComponentType))
        }
        hint={hint}
      >
        {title}
      </NavItem>
    );
  };

  const isCurrent = (row: Tool | MenuLink): boolean => {
    if (!('to' in row)) return where.tool === row.name;
    const { to } = row;
    if ('pane' in to)
      return where.tool === 'structure' && where.place?.pane === to.pane && !onOwnDoc;
    return 'doc' in to ? onDoc(to.doc) : 'tool' in to && where.tool === to.tool;
  };
  const isWaiting = (row: Tool | MenuLink): boolean => {
    if (!('to' in row)) return (badges[row.name]?.count ?? 0) > 0;
    return 'pane' in row.to && (counts?.[row.to.pane]?.drafts ?? 0) > 0;
  };

  return (
    <nav aria-label="Studio" className={`ash-nav ash-nav--${variant}`}>
      {groupTools(tools, menu).map((group) => (
        <Fragment key={group.title || 'top'}>
          <FoldGroup
            title={group.title}
            fold={group.fold}
            current={group.tools.some(isCurrent)}
            waiting={group.tools.some(isWaiting)}
          >
            {group.tools.map((tool) => {
              if ('to' in tool) return ownLink(tool);
              // From another tool, back to where you were; pressed again, the tool's front page.
              const link = resume(tool.name, where.tool) ?? linkTo({ tool: tool.name });
              const isContent = tool.name === 'structure';
              const subs =
                isContent &&
                (menu.lists === 'always' || (menu.lists === 'open' && where.tool === 'structure'));
              return (
                <div key={tool.name}>
                  <NavItem
                    href={link.href}
                    onClick={go(link)}
                    current={where.tool === tool.name && !(isContent && (where.place || onOwnDoc))}
                    Icon={toolIcon(tool.name)}
                    hint={toolHint(tool.name)}
                    badge={badges[tool.name]}
                    tour={`tool-${tool.name}`}
                  >
                    {tool.title}
                  </NavItem>
                  {subs ? <div className="ash-subs">{listLinks(true)}</div> : null}
                </div>
              );
            })}
          </FoldGroup>
          {menu.lists === 'group' &&
          group.tools.some((t) => 'name' in t && t.name === 'structure') ? (
            <div className="ash-group">
              <div className="ash-group__title">On the website</div>
              {listLinks(false)}
            </div>
          ) : null}
        </Fragment>
      ))}
      {tools.some((t) => t.name === 'structure') && menu.recent > 0 ? (
        <RecentGroup limit={menu.recent} onNavigate={onNavigate} />
      ) : null}
      {variant === 'drawer' ? (
        <>
          <FootLinks tools={tools} onNavigate={onNavigate} />
          <SiteCard />
        </>
      ) : null}
    </nav>
  );
}

/** A group of rows. With `fold` its heading opens and closes it; the open screen's group stays open. */
function FoldGroup({
  title,
  fold,
  current,
  waiting,
  children,
}: {
  title: string;
  fold?: 'open' | 'closed';
  current: boolean;
  waiting: boolean;
  children: ReactNode;
}) {
  const key = `ncs-studio-menu:${title}`;
  const [open, setOpen] = useState(() => {
    try {
      return (window.localStorage.getItem(key) ?? fold) !== 'closed';
    } catch {
      return fold !== 'closed';
    }
  });
  if (!fold) {
    return (
      <div className="ash-group">
        {title ? <div className="ash-group__title">{title}</div> : null}
        {children}
      </div>
    );
  }
  const shown = open || current;
  const toggle = () => {
    setOpen(!shown);
    try {
      window.localStorage.setItem(key, shown ? 'closed' : 'open');
    } catch {
      // Private browsing: the choice lasts until the page closes.
    }
  };
  return (
    <div className="ash-group" data-closed={shown ? undefined : ''}>
      <button
        type="button"
        className="ash-group__title"
        aria-expanded={shown}
        aria-disabled={current || undefined}
        onClick={current ? undefined : toggle}
      >
        {title}
        {!shown && waiting ? (
          <span className="ash-fold__dot" role="img" aria-label="Something inside is waiting" />
        ) : null}
        <ChevronDownIcon aria-hidden className="ash-fold__chev" />
      </button>
      {children}
    </div>
  );
}

/** The site's own card at the foot of the menu (menu.card), hidden while it is collapsed. */
function SiteCard() {
  const Card = ui().menu?.card;
  return Card ? (
    <div className="ash-slot">
      <Card />
    </div>
  ) : null;
}

/** Site Guide and "View the website": the rail's foot, and the drawer's last group. */
function FootLinks({ tools, onNavigate }: { tools: Tool[]; onNavigate?: () => void }) {
  const linkTo = useStudioLink();
  const where = useWhere();
  const foot = tools.filter((t) => menuSettings().foot.includes(t.name));
  return (
    <div className="ash-group ash-group--foot">
      {foot.map((tool) => {
        const link = linkTo({ tool: tool.name });
        return (
          <NavItem
            key={tool.name}
            href={link.href}
            onClick={(e) => {
              link.onClick(e);
              onNavigate?.();
            }}
            current={where.tool === tool.name}
            Icon={toolIcon(tool.name)}
            hint={toolHint(tool.name)}
            tour={`tool-${tool.name}`}
          >
            {tool.title}
          </NavItem>
        );
      })}
      <NavItem
        href={siteHome()}
        external
        Icon={EarthGlobeIcon}
        hint="Open the live website in a new tab"
      >
        View the website
      </NavItem>
    </div>
  );
}

/** "3m", "2h", "5d": short enough for the edge of a rail row. */
function shortAgo(iso: string, now = Date.now()): string {
  const mins = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** The last few documents changed, one tap from anywhere. */
function RecentGroup({ limit, onNavigate }: { limit: number; onNavigate?: () => void }) {
  const linkTo = useStudioLink();
  const recent = useRecentDocs(limit);
  if (recent.length === 0) return null;
  const hint = (d: RecentDoc) =>
    `${d.name}, changed ${new Date(d.updatedAt).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}${d.draft ? ' (not published yet)' : ''}`;
  return (
    <div className="ash-group ash-group--recent">
      <div className="ash-group__title">Recently edited</div>
      {recent.map((d) => {
        const link = linkTo({ doc: d.id, type: d.type });
        const Icon = deskTypeIcon(d.type) as ComponentType;
        return (
          <NavItem
            key={d.id}
            href={link.href}
            onClick={(e) => {
              link.onClick(e);
              onNavigate?.();
            }}
            Icon={Icon}
            hint={hint(d)}
            trail={shortAgo(d.updatedAt)}
          >
            {d.name}
            {d.draft ? <span className="ash-item__draft"> · draft</span> : null}
          </NavItem>
        );
      })}
    </div>
  );
}

// -----------------------------------------------------------------------------
// The rail
// -----------------------------------------------------------------------------

function Rail({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const visited = usePlaces();
  const { tools } = useWorkspace();
  const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
  const keys = mac ? '⌘ \\' : 'Ctrl \\';
  const linkTo = useStudioLink();
  const home = linkTo({ tool: 'home' });
  const words = nameLines(brand.name);
  const { markShape } = menuSettings();
  const Own = ui().menu?.brand;

  return (
    <aside className="ash-rail" aria-label="Studio menu" data-tour="shell-rail">
      <a
        href={home.href}
        onClick={home.onClick}
        className={cx('ash-brand', Own && 'ash-brand--own')}
        aria-label={Own ? `${words.full}: Home` : undefined}
        title={collapsed ? `${words.full}: Home` : undefined}
      >
        {Own && !collapsed ? (
          <Own />
        ) : (
          <>
            <span className={cx('ash-brand__mark', `ash-brand__mark--${markShape}`)} aria-hidden>
              <img src={ui().menu?.mark ?? '/favicon.svg'} alt="" draggable={false} />
            </span>
            <span className="ash-brand__words">
              {words.lead && <span className="ash-brand__lead">{words.lead}</span>}
              <span className="ash-brand__name">{words.name}</span>
            </span>
          </>
        )}
      </a>
      <div className="ash-rail__scroll">
        <ToolList tools={tools} variant="rail" places={visited} />
      </div>
      <div className="ash-rail__foot">
        <FootLinks tools={tools} />
        <SiteCard />
        <button
          type="button"
          className="ash-collapse"
          data-tour="shell-collapse"
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expand the menu' : 'Collapse the menu'}
          title={`${collapsed ? 'Expand' : 'Collapse'} the menu (${keys})`}
        >
          <span className="ash-collapse__icon" aria-hidden>
            {collapsed ? <DoubleChevronRightIcon /> : <DoubleChevronLeftIcon />}
          </span>
          <span className="ash-collapse__label">Collapse menu</span>
          <kbd className="ash-collapse__keys">{keys}</kbd>
        </button>
        <button
          type="button"
          className="ash-shortcuts"
          onClick={openShortcuts}
          title="Keyboard shortcuts (?)"
        >
          <span className="ash-shortcuts__label">Keyboard shortcuts</span>
          <kbd className="ash-shortcuts__key">?</kbd>
        </button>
      </div>
    </aside>
  );
}

// -----------------------------------------------------------------------------
// The top bar's lead: where you are, and a search box that says what it finds
// -----------------------------------------------------------------------------

function useScreenTitle(): string {
  const { tools } = useWorkspace();
  const where = useWhere();
  if (where.tool === 'structure' && where.pane) {
    return where.place?.title ?? getDeskModel().labels[where.pane] ?? 'Content';
  }
  return tools.find((t) => t.name === where.tool)?.title ?? 'Home';
}

/**
 * The Drafts / Published pill: only its small arrow is a button, and the word beside it is plain
 * text, so a tap on "Drafts" did nothing (2026-12-13, seen on a phone). A press anywhere on the
 * pill presses the arrow.
 */
function pressPerspectivePill(target: EventTarget | null) {
  const pill = (target as HTMLElement | null)?.closest?.('[data-ui="ReleasesNav"]');
  if (!pill || (target as HTMLElement).closest('button, a')) return;
  pill.querySelector<HTMLButtonElement>('[data-ui="MenuButton"]')?.click();
}

/** Opens the command palette, which keeps Sanity's own search as "Search all content...". */
function openPalette() {
  window.dispatchEvent(new Event(PALETTE_OPEN_EVENT));
}

/**
 * Phones: the bar has no search box, so Sanity's magnifying glass is the way in. It opens
 * the same command palette the wide box does (a full-screen sheet on a phone; "Search all content..."
 * in it still reaches Sanity's own search). The menu button and the glass also get the tour's
 * anchor names, so the tour can point at them instead of falling back to a note in the middle.
 */
function PhoneBarHooks({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const mark = () => {
      // The first button in Sanity's row is the one that opens the phone menu.
      const menu = root.querySelector<HTMLElement>('button');
      menu?.setAttribute('data-tour', 'shell-rail');
      // Sanity gives it an icon and no name.
      if (menu && !menu.textContent?.trim()) menu.setAttribute('aria-label', 'Menu');
      root
        .querySelector<HTMLElement>('[data-testid="studio-search"]')
        ?.setAttribute('data-tour', 'shell-search');
    };
    mark();
    const seen = new MutationObserver(mark);
    seen.observe(root, { childList: true, subtree: true });
    return () => seen.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className="ash-bar__sanity"
      onClick={(e) => pressPerspectivePill(e.target)}
      onClickCapture={(e) => {
        const hit = (e.target as HTMLElement).closest('[data-testid="studio-search"]');
        if (!hit || document.documentElement.dataset.ashSearchPass) return;
        e.preventDefault();
        e.stopPropagation();
        openPalette();
      }}
    >
      {children}
    </div>
  );
}

/**
 * Is the page's own heading, saying the same words as the bar, on screen? Then the bar leaves
 * the name to it and says only the date or the way back; scroll the heading away and the name
 * comes into the bar.
 */
function useHeadingInView(name: string, anyHeading: boolean): boolean {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const main = document.querySelector('.si-shell__main');
    if (!main) return;
    let timer: number | undefined;
    const look = () => {
      timer = undefined;
      const heads = main.querySelectorAll<HTMLElement>('h1');
      setInView(
        [...heads].some((h) => {
          // A list may head itself more exactly than the menu does ("Custom pages" under Pages).
          if (!anyHeading && h.textContent?.trim() !== name) return false;
          const r = h.getBoundingClientRect();
          return r.height > 0 && r.bottom > 60 && r.top < window.innerHeight;
        }),
      );
    };
    const soon = () => {
      timer ??= window.setTimeout(look, 80);
    };
    look();
    const seen = new MutationObserver(soon);
    seen.observe(main, { childList: true, subtree: true });
    window.addEventListener('scroll', soon, { capture: true, passive: true });
    window.addEventListener('resize', soon);
    return () => {
      window.clearTimeout(timer);
      seen.disconnect();
      window.removeEventListener('scroll', soon, { capture: true });
      window.removeEventListener('resize', soon);
    };
  }, [name, anyHeading]);
  return inView;
}

function BarLead() {
  const title = useScreenTitle();
  const today = useToday();
  const where = useWhere();
  const linkTo = useStudioLink();
  const { tools } = useWorkspace();
  const docTitle = useDocTitle(where.tool === 'structure' ? where.doc : undefined);
  const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
  // Inside Content the small line under the title is the way back: Content, then the list.
  const contentTitle = tools.find((t) => t.name === 'structure')?.title ?? 'Content';
  // Only when there is somewhere to go back to (a known list, or a document open).
  const inContent =
    where.tool === 'structure' &&
    Boolean(where.pane) &&
    (Boolean(docTitle) || where.intent || title !== 'Content');
  const content = linkTo({ tool: 'structure' });
  const list = where.pane ? linkTo({ pane: where.place?.open ?? where.pane }) : null;
  // Opened from a link that names it: those words stand in until the document's own title loads.
  const opening = useOpeningTitle([where.tool, where.pane, where.doc].join('/'), docTitle);
  const name = docTitle ?? opening ?? (where.intent ? 'Untitled' : title);
  const repeated = useHeadingInView(name, !docTitle && !where.intent);
  return (
    <div className="ash-bar__lead">
      <div className="ash-bar__where" data-heading={repeated ? 'in-view' : undefined}>
        <span className="ash-bar__title" data-morph-doc="" title={name}>
          {name}
        </span>
        {inContent ? (
          <nav className="ash-crumbs" aria-label="Where you are">
            <a href={content.href} onClick={content.onClick}>
              {contentTitle}
            </a>
            {(docTitle || where.intent) && list && title !== 'Content' ? (
              <>
                <span className="ash-crumbs__sep" aria-hidden>
                  /
                </span>
                <a href={list.href} onClick={list.onClick}>
                  {title}
                </a>
              </>
            ) : null}
          </nav>
        ) : (
          <span className="ash-bar__date">{today}</span>
        )}
      </div>
      <button type="button" className="ash-search" data-tour="shell-search" onClick={openPalette}>
        <span className="ash-search__icon" aria-hidden>
          <SearchIcon />
        </span>
        <span className="ash-search__text">Search or jump to…</span>
        <kbd className="ash-search__keys">{mac ? '⌘ K' : 'Ctrl K'}</kbd>
      </button>
    </div>
  );
}

// -----------------------------------------------------------------------------
// The plugin
// -----------------------------------------------------------------------------

/**
 * Phones: Live preview shows one panel at a time (the page, the page list, the editor),
 * switched by Sanity's tab row. A tap on something in the page records what was tapped in the
 * address but leaves the page panel showing, so on a phone nothing seemed to happen. When the
 * tapped field changes, this switches to the editor tab. Moving to another page (no field in the
 * address) and going back to the page tab by hand are left alone.
 */
function PhonePreviewOpener() {
  useRouterState();
  const last = useRef<string | null>(null);
  const key = typeof window === 'undefined' ? null : previewFieldKey(window.location.hash);
  useEffect(() => {
    const before = last.current;
    last.current = key;
    if (!key || key === before) return;
    // The editor tab exists only while Live preview is in its one-panel phone layout.
    window.setTimeout(() => document.getElementById('presentation-narrow-tab-content')?.click(), 0);
  }, [key]);
  return null;
}

export interface ShellOptions {
  /** The kit's config: Home draws from it. */
  kit: KitConfig;
  /** The site's own desk (deskStructure in src/sanity/structure.ts). */
  desk: DeskResolver;
}

/** Register it LAST, so every other plugin's tools are already in the list. */
export const interfaceShell = definePlugin<ShellOptions>((options) => {
  const Home = makeHome(options.kit);

  function ShellLayout(props: LayoutProps) {
    const wide = useWide();
    const scheme = useColorSchemeValue();
    const [collapsed, toggle] = useCollapseState();
    // Live preview has three panels of its own. Under 1440px the wide menu would push the last one
    // off the screen, so the menu folds there by itself; its button still opens it.
    const previewing = useWhere().tool === 'presentation';
    const [openedHere, setOpenedHere] = useState(false);
    const folds = previewing && window.innerWidth < 1440;
    useEffect(() => setOpenedHere(false), [previewing]);
    const narrow = wide && (collapsed || (folds && !openedHere));
    const press = folds && !collapsed ? () => setOpenedHere((v) => !v) : toggle;
    const menu = menuSettings();
    useDeskModel(options.desk);
    // On <html>, so dialogs and menus drawn outside the Studio's box follow the scheme too.
    useLayoutEffect(() => {
      document.documentElement.dataset.siScheme = scheme;
    }, [scheme]);
    return (
      <ScreenMotion
        data-si-shell=""
        className="si-shell"
        data-wide={wide ? '' : undefined}
        data-collapsed={narrow ? '' : undefined}
        data-treatment={menu.treatment}
        data-marker={menu.marker}
        data-headings={menu.headings}
        data-density={menu.density}
        data-icons={ui().menu?.showIcons === false ? 'off' : undefined}
      >
        <style>{interfaceVars() + atScale(SHELL_CSS) + ONE_LOOK_CSS}</style>
        <CommandPalette guide={options.kit?.guide} />
        <PublishMoment />
        <StartFrom />
        <ShortcutsSheet />
        {!wide && <PhonePreviewOpener />}
        {wide && (
          <CollapsedContext.Provider value={narrow}>
            <Rail collapsed={narrow} onToggle={press} />
          </CollapsedContext.Provider>
        )}
        <div className="si-shell__main">{props.renderDefault(props)}</div>
      </ScreenMotion>
    );
  }

  function ShellToolMenu(props: ToolMenuProps) {
    // Wide: the menu has the tools, so the top bar's tab row draws nothing.
    if (props.context === 'topbar') return <></>;
    // Phone drawer: the same groups, closing the drawer on a tap.
    return <ToolList tools={props.tools} onNavigate={props.closeSidebar} variant="drawer" />;
  }

  if (!interfaceOn()) return { name: 'ncs-interface-shell' };
  return {
    name: 'ncs-interface-shell',
    studio: { components: { layout: ShellLayout, toolMenu: ShellToolMenu } },
    // The kit's Home tool keeps its name, title, icon and place; only what it draws changes.
    tools: (prev) =>
      homeSettings().arrangement === 'kit'
        ? prev
        : prev.map((t) => (t.name === 'home' ? { ...t, component: Home } : t)),
  };
});

/**
 * The root navbar (sanity.config.ts), in the Studio's own theme and scheme. Wide: where you
 * are and a search box, Sanity's own icons, the bell, New and the account menu. Phone:
 * Sanity's row, the bell, a round + and the avatar.
 */
export function makeShellNavbar(theme: RootTheme) {
  return function ShellNavbar(props: NavbarProps) {
    const wide = useWide();
    const scheme = useColorSchemeValue();
    const bell = ui().bell?.hide ? null : <NotificationBell />;
    return (
      <ThemeProvider theme={theme} scheme={scheme}>
        {wide ? (
          <div className="si-shell__bar">
            <BarLead />
            <div className="ash-bar__sanity" onClick={(e) => pressPerspectivePill(e.target)}>
              {props.renderDefault(props)}
            </div>
            <div className="ash-bar__end">
              {bell}
              <NewMenu />
              <AccountMenu />
            </div>
          </div>
        ) : (
          // Phones have no room for the lead; Sanity's own row keeps the menu button and search.
          <div className="si-shell__bar si-shell__bar--phone">
            <PhoneBarHooks>{props.renderDefault(props)}</PhoneBarHooks>
            <div className="ash-bar__end">
              {bell}
              <NewMenu compact />
              <AccountMenu />
            </div>
          </div>
        )}
      </ThemeProvider>
    );
  };
}
