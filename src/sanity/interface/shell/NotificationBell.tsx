// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care (a site adds its own sources in bell.sources)
// =============================================================================
// The notification bell in the top bar
// =============================================================================
// A bell with an unread count, opening a short list with Unread and All tabs (the sliding
// pill), grouped Today / Last 7 days / Earlier this month / Older (src/lib/studio-time-groups.ts):
// one line per item (icon, title, how long ago), and a click goes to the screen that explains
// it. "Mark all read" sits in the header. The pattern is Linear's and Plain's inbox popover and
// the Contra and Microsoft Loop panels, kept quiet.
//
// What it lists (the rules, sorting and unread logic are src/lib/studio-notifications.ts,
// unit tested): the website's last update (going live, live, failed), new form messages, RSVP
// counts, and whatever the site's own sources say (bell.sources in its config). A source is
// read only when this person has its tool, and a click opens that tool.
//
// Reads are quiet and gentle: once a minute (never faster), only while the tab is visible,
// again when the tab comes back, and a few seconds after a Publish. A failed read keeps what
// was known and says nothing: there is no error banner anywhere in the bell.
//
// "Read" is per browser (localStorage). Escape closes and puts focus back on the bell; on a
// phone (640px and under) the list is a bottom sheet over a dim backdrop.
// =============================================================================

import { atScale } from '../ui/vars';
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
  type MouseEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { useClient, useWorkspace } from 'sanity';
import { BellIcon } from '@sanity/icons/Bell';
import { CloseIcon } from '@sanity/icons/Close';
import { EarthGlobeIcon } from '@sanity/icons/EarthGlobe';
import { EnvelopeIcon } from '@sanity/icons/Envelope';
import { UsersIcon } from '@sanity/icons/Users';
import { InfoOutlineIcon } from '@sanity/icons/InfoOutline';
import { ui } from '../../../lib/studio-interface';
import {
  badgeText,
  bellLabel,
  buildNotifications,
  isUnread,
  markAllRead,
  markRead,
  MIN_POLL_MS,
  newFirstSeen,
  parseSeen,
  pruneFirstSeen,
  shortAgo,
  unreadCount,
  type DeployInput,
  type MessageInput,
  type NoteKind,
  type Notification,
  type RsvpInput,
  type SeenState,
  type SiteNoteInput,
} from '../../../lib/studio-notifications';
import { DEPLOY_STATUS_PATH, PUBLISHED_EVENT, useStudioLink } from '../../kit/shared';
import { RSVPS_API } from '../../mail/rsvpData';
import { EmptyState } from '../ui/EmptyState';
import { DELIGHT_CSS, MOMENTS, ms, play, RollingNumber, SlidingPill, useRise } from '../ui/delight';
import { groupByTime } from '../../../lib/studio-time-groups';
import { FONT, HAIRLINE, INK, MOTION, RADIUS, space, SURFACE_CSS } from '../ui/surface';
import { studioApi, WORKFLOW_API_VERSION } from '../../workflow/studioApi';

const SEEN_KEY = 'ncs-studio-bell-seen';
const FIRST_KEY = 'ncs-studio-bell-first';

const KIND_ICON: Record<NoteKind, ComponentType> = {
  deploy: EarthGlobeIcon,
  message: EnvelopeIcon,
  rsvp: UsersIcon,
  site: InfoOutlineIcon,
};

// -----------------------------------------------------------------------------
// Browser storage (blocked storage just means nothing is remembered)
// -----------------------------------------------------------------------------

function readStore(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeStore(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* blocked or full: the bell still works for this visit */
  }
}
function readFirstSeen(): Record<string, string> {
  try {
    const v = JSON.parse(readStore(FIRST_KEY) ?? '{}') as unknown;
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, string>) : {};
  } catch {
    return {};
  }
}

// -----------------------------------------------------------------------------
// The quiet reads
// -----------------------------------------------------------------------------

interface Sources {
  deploy: DeployInput | null;
  messages: MessageInput[] | null;
  rsvps: RsvpInput[] | null;
  /** The site's own sources, by id. */
  site: Record<string, SiteNoteInput[] | null>;
  /** True once every source this person can read has answered at least once. */
  complete: boolean;
}

const EMPTY: Sources = {
  deploy: null,
  messages: null,
  rsvps: null,
  site: {},
  complete: false,
};

async function readDeploy(): Promise<DeployInput | null> {
  try {
    const r = await fetch(DEPLOY_STATUS_PATH, { cache: 'no-store' });
    if (!r.ok) return null;
    const j = (await r.json()) as Partial<DeployInput>;
    return typeof j.configured === 'boolean' && typeof j.state === 'string'
      ? { configured: j.configured, state: j.state, at: typeof j.at === 'string' ? j.at : null }
      : null;
  } catch {
    return null;
  }
}

/**
 * Reads every source this person has the tool for. Never throws, never faster than once a
 * minute, pauses while the tab is hidden, and keeps the last good answer when a read fails.
 */
function useSources(): Sources {
  const client = useClient({ apiVersion: WORKFLOW_API_VERSION });
  const { tools } = useWorkspace();
  const toolKey = tools.map((t) => t.name).join(',');
  const [sources, setSources] = useState<Sources>(EMPTY);

  useEffect(() => {
    const has = (name: string) => toolKey.split(',').includes(name);
    let cancelled = false;
    let busy = false;
    let last = 0;

    const load = async () => {
      // Hidden tabs wait; a read inside the minimum gap is skipped.
      if (cancelled || busy || document.hidden) return;
      if (Date.now() - last < MIN_POLL_MS - 1000) return;
      busy = true;
      last = Date.now();
      try {
        const own = (ui().bell?.sources ?? []).filter((s) => !s.tool || has(s.tool));
        const [deploy, messages, rsvps, ...found] = await Promise.all([
          readDeploy(),
          has('messages')
            ? studioApi<{ messages?: MessageInput[] }>(client, '/api/studio/messages/').then((r) =>
                r.body.ok && Array.isArray(r.body.messages) ? r.body.messages : null,
              )
            : null,
          has('rsvps')
            ? studioApi<{ events?: RsvpInput[] }>(client, RSVPS_API).then((r) =>
                r.body.ok && Array.isArray(r.body.events) ? r.body.events : null,
              )
            : null,
          ...own.map((s) => s.load(client).catch(() => null)),
        ]);
        if (cancelled) return;
        setSources((prev) => {
          const next = {
            deploy: deploy ?? prev.deploy,
            messages: messages ?? prev.messages,
            rsvps: rsvps ?? prev.rsvps,
            site: Object.fromEntries(
              own.map((s, i) => [s.id, found[i] ?? prev.site[s.id] ?? null]),
            ),
          };
          return {
            ...next,
            complete:
              next.deploy !== null &&
              (!has('messages') || next.messages !== null) &&
              (!has('rsvps') || next.rsvps !== null) &&
              own.every((s) => next.site[s.id] !== null),
          };
        });
      } catch {
        /* silent */
      } finally {
        busy = false;
      }
    };

    let soon: number | undefined;
    const afterPublish = () => {
      window.clearTimeout(soon);
      soon = window.setTimeout(() => {
        last = 0;
        void load();
      }, 5000);
    };
    const onVisible = () => {
      if (!document.hidden) void load();
    };
    void load();
    const timer = window.setInterval(() => void load(), MIN_POLL_MS);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener(PUBLISHED_EVENT, afterPublish);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.clearTimeout(soon);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener(PUBLISHED_EVENT, afterPublish);
    };
  }, [client, toolKey]);

  return sources;
}

// -----------------------------------------------------------------------------
// The bell
// -----------------------------------------------------------------------------

export function NotificationBell() {
  const sources = useSources();
  const linkTo = useStudioLink();
  const { tools } = useWorkspace();
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [seen, setSeen] = useState<SeenState>(() => parseSeen(readStore(SEEN_KEY), Date.now()));
  const [firstSeen, setFirstSeen] = useState<Record<string, string>>(readFirstSeen);
  const [place, setPlace] = useState<CSSProperties>({});
  const [tab, setTab] = useState<'unread' | 'all'>('all');
  const tabsRef = useRef<HTMLDivElement>(null);

  // Keep "now" fresh whenever new facts arrive, so times and Today/Earlier are right.
  useEffect(() => setNow(Date.now()), [sources]);

  const notes = useMemo(
    () =>
      buildNotifications({
        now,
        deploy: sources.deploy,
        messages: sources.messages,
        rsvps: sources.rsvps,
        site: sources.site,
        firstSeen,
      }).filter((n) => tools.some((t) => t.name === n.tool)),
    [now, sources, firstSeen, tools],
  );

  // Remember when facts with no time of their own were first seen.
  useEffect(() => {
    const add = newFirstSeen(notes, firstSeen);
    if (Object.keys(add).length === 0) return;
    const next = { ...(sources.complete ? pruneFirstSeen(firstSeen, notes) : firstSeen), ...add };
    setFirstSeen(next);
    writeStore(FIRST_KEY, JSON.stringify(next));
  }, [notes, firstSeen, sources.complete]);

  const saveSeen = useCallback((next: SeenState) => {
    setSeen(next);
    writeStore(SEEN_KEY, JSON.stringify(next));
  }, []);

  const unread = unreadCount(notes, seen);

  // A gentle nudge when the count goes up (never for the first reading of the visit):
  // the bell swings once and the badge pops. The number itself rolls to the new count.
  // Nothing is announced: the bell's label already says the count when someone reaches it.
  const rises = useRise(unread, sources.complete);
  useEffect(() => {
    if (!rises) return;
    play(buttonRef.current?.querySelector('svg'), MOMENTS.nudge, ms(MOTION.reveal), MOTION.ease);
    play(buttonRef.current?.querySelector('.asb-badge'), MOMENTS.pop, ms(MOTION.glide));
  }, [rises]);
  const shown = useMemo(
    () => (tab === 'unread' ? notes.filter((n) => isUnread(n, seen)) : notes),
    [tab, notes, seen],
  );
  const groups = groupByTime(shown, (n) => n.at, now);

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  }, []);

  // Place the panel under the bell (a phone sheet ignores this in CSS).
  const placePanel = useCallback(() => {
    const r = buttonRef.current?.getBoundingClientRect();
    if (!r) return;
    setPlace({
      top: Math.round(r.bottom + 8),
      right: Math.max(8, Math.round(window.innerWidth - r.right - 8)),
    });
  }, []);

  const toggle = () => {
    if (open) return close();
    placePanel();
    setNow(Date.now());
    // Opens on Unread when something is waiting, otherwise on All.
    setTab(unread > 0 ? 'unread' : 'all');
    setOpen(true);
  };

  // Escape closes (anywhere), a resize places the panel again, and focus moves into the
  // panel when it opens.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      close();
    };
    const onResize = () => placePanel();
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', onResize);
    panelRef.current?.querySelector<HTMLElement>('button, a[href]')?.focus();
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', onResize);
    };
  }, [open, close, placePanel]);

  const row = (n: Notification) => {
    const link = linkTo({ tool: n.tool });
    const Icon = KIND_ICON[n.kind];
    const fresh = isUnread(n, seen);
    return (
      <li key={n.id}>
        <a
          className={['asb-row', fresh ? 'asb-row--new' : '', n.urgent ? 'asb-row--urgent' : '']
            .filter(Boolean)
            .join(' ')}
          href={link.href}
          onClick={(e: MouseEvent) => {
            saveSeen(markRead(seen, n.id));
            link.onClick(e);
            close(false);
          }}
        >
          <span className="asb-row__icon" aria-hidden>
            <Icon />
          </span>
          <span className="asb-row__title">
            {n.title}
            {fresh ? <span className="asb-sr"> (unread)</span> : null}
          </span>
          <span className="asb-row__time">{shortAgo(n.at, now)}</span>
          <span className="asb-row__dot" aria-hidden />
        </a>
      </li>
    );
  };

  const section = (title: string, list: Notification[]) =>
    list.length === 0 ? null : (
      <section key={title} aria-label={title}>
        <h3 className="asb-group">{title}</h3>
        <ul className="asb-list">{list.map(row)}</ul>
      </section>
    );

  return (
    <>
      <style>{atScale(BELL_CSS) + DELIGHT_CSS}</style>
      <button
        ref={buttonRef}
        type="button"
        className="asb-btn"
        aria-label={bellLabel(unread)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        data-tour="shell-bell"
        onClick={toggle}
      >
        <BellIcon aria-hidden />
        {unread > 0 ? (
          <span className="asb-badge" aria-hidden>
            <RollingNumber value={unread} format={badgeText} />
          </span>
        ) : null}
      </button>
      {open && typeof document !== 'undefined'
        ? createPortal(
            <div className="asb-layer" onMouseDown={(e) => e.target === e.currentTarget && close()}>
              <style>{atScale(SURFACE_CSS)}</style>
              <div
                ref={panelRef}
                id={panelId}
                className="asb-panel"
                role="dialog"
                aria-label="Notifications"
                style={place}
              >
                <header className="asb-head">
                  <h2 className="asb-title">Notifications</h2>
                  {unread > 0 ? (
                    <button
                      type="button"
                      className="asb-link"
                      onClick={() => saveSeen(markAllRead(seen, notes, Date.now()))}
                    >
                      Mark all read
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="asb-x"
                    aria-label="Close notifications"
                    onClick={() => close()}
                  >
                    <CloseIcon aria-hidden />
                  </button>
                </header>
                <div className="asb-tabs" role="group" aria-label="Show" ref={tabsRef} data-pill="">
                  <SlidingPill host={tabsRef} watch={tab} />
                  <button
                    type="button"
                    className="asb-tab"
                    aria-pressed={tab === 'unread'}
                    onClick={() => setTab('unread')}
                  >
                    Unread
                    {unread > 0 ? (
                      <span className="asb-tab__count asu-num">
                        <RollingNumber value={unread} />
                      </span>
                    ) : null}
                  </button>
                  <button
                    type="button"
                    className="asb-tab"
                    aria-pressed={tab === 'all'}
                    onClick={() => setTab('all')}
                  >
                    All
                  </button>
                </div>
                <div className="asb-body">
                  {notes.length === 0 ? (
                    <EmptyState icon="overview" moment="rest" title="You are all caught up">
                      News about your website and messages will show up here.
                    </EmptyState>
                  ) : shown.length === 0 ? (
                    <EmptyState icon="overview" moment="rest" title="All clear">
                      Nothing unread. Everything you have seen is under All.
                    </EmptyState>
                  ) : (
                    groups.map((g) => section(g.label, g.items))
                  )}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

// -----------------------------------------------------------------------------
// Styles (plain CSS; every class starts .asb- so nothing collides with Sanity's)
// -----------------------------------------------------------------------------

const BELL_CSS = `
.asb-btn{position:relative;flex:none;display:grid;place-items:center;width:38px;height:38px;padding:0;border:0;border-radius:10px;background:transparent;color:${INK.ink};cursor:pointer;transition:background ${MOTION.fast} ${MOTION.ease}}
.asb-btn:hover,.asb-btn[aria-expanded="true"]{background:${INK.soft}}
.asb-btn:focus-visible{outline:2px solid ${INK.accent};outline-offset:2px}
.asb-btn svg{width:24px;height:24px;transform-origin:50% 12%}
.asb-badge{position:absolute;top:2px;right:1px;min-width:17px;height:17px;padding:0 4px;border-radius:${RADIUS.pill};background:${INK.accent};color:var(--si-on-accent);font:700 11px/17px ${FONT.body};text-align:center;box-sizing:border-box;box-shadow:0 0 0 2px ${INK.ground}}
.asb-layer{position:fixed;inset:0;z-index:1000000}
.asb-panel{position:fixed;display:flex;flex-direction:column;width:380px;max-width:calc(100vw - 16px);max-height:min(560px,calc(100vh - 80px));background:${INK.card};color:${INK.ink};border:${HAIRLINE};border-radius:${RADIUS.md};box-shadow:0 12px 32px rgba(0,0,0,.18),0 2px 6px rgba(0,0,0,.1);font-family:${FONT.body};overflow:hidden;animation:asb-in ${MOTION.fast} ${MOTION.ease}}
.asb-head{display:flex;align-items:center;gap:${space(1)};padding:${space(1.5)} ${space(1.5)} ${space(1.5)} ${space(2)};border-bottom:${HAIRLINE}}
.asb-title{flex:1 1 auto;margin:0;font-family:${FONT.display};font-size:19px;font-weight:400;line-height:1.2}
.asb-link{flex:none;min-height:32px;padding:0 ${space(1)};border:0;border-radius:8px;background:transparent;color:${INK.accent};font:600 13.5px ${FONT.body};cursor:pointer}
.asb-link:hover{background:${INK.tint}}
.asb-link:focus-visible,.asb-x:focus-visible,.asb-row:focus-visible{outline:2px solid ${INK.accent};outline-offset:-2px}
.asb-x{display:none;flex:none;place-items:center;width:36px;height:36px;padding:0;border:0;border-radius:8px;background:transparent;color:${INK.muted};cursor:pointer}
.asb-x svg{width:22px;height:22px}
.asb-tabs{position:relative;display:flex;gap:${space(0.5)};padding:${space(1)} ${space(2)};border-bottom:${HAIRLINE}}
.asb-tab{display:inline-flex;align-items:center;gap:${space(0.75)};min-height:44px;padding:0 ${space(2)};border:1px solid transparent;border-radius:${RADIUS.pill};background:transparent;color:${INK.muted};font:600 14px ${FONT.body};cursor:pointer;transition:color ${MOTION.fast} ${MOTION.ease}}
.asb-tab:hover{color:${INK.ink}}
.asb-tab[aria-pressed="true"]{color:${INK.ink}}
.asb-tab:focus-visible{outline:2px solid ${INK.accent};outline-offset:2px}
.asb-tab__count{min-width:20px;padding:0 6px;border-radius:${RADIUS.pill};background:${INK.accent};color:var(--si-on-accent);font-size:12px;line-height:20px;text-align:center}
.asb-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:${space(0.5)} 0 ${space(1)}}
.asb-group{margin:0;padding:${space(1.5)} ${space(2)} ${space(0.5)};font:700 11.5px ${FONT.body};letter-spacing:.08em;text-transform:uppercase;color:${INK.muted}}
.asb-list{list-style:none;margin:0;padding:0}
.asb-row{display:flex;align-items:center;gap:${space(1.5)};min-height:48px;padding:${space(0.5)} ${space(2)};color:${INK.ink};text-decoration:none;font-size:14.5px;transition:background ${MOTION.fast} ${MOTION.ease}}
.asb-row:hover{background:${INK.soft}}
.asb-row__icon{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:${INK.soft};color:${INK.muted}}
.asb-row--new .asb-row__icon{background:${INK.tint};color:${INK.accent}}
.asb-row--urgent .asb-row__icon{background:var(--si-alert-bg);color:var(--si-alert-fg)}
.asb-row__icon svg{width:20px;height:20px}
.asb-row__title{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:${INK.muted}}
.asb-row--new .asb-row__title{color:${INK.ink};font-weight:600}
.asb-row__time{flex:none;font-size:12.5px;color:${INK.muted};white-space:nowrap}
.asb-row__dot{flex:none;width:8px;height:8px;border-radius:50%;background:transparent}
.asb-row--new .asb-row__dot{background:${INK.accent}}
.asb-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@keyframes asb-in{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
@keyframes asb-sheet{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}
@media (max-width:640px){
  .asb-layer{background:rgba(0,0,0,.45)}
  .asb-panel{top:auto!important;right:0!important;left:0;bottom:0;width:auto;max-width:none;max-height:82vh;border-radius:16px 16px 0 0;border-bottom:0;animation:asb-sheet ${MOTION.base} ${MOTION.ease}}
  .asb-x{display:grid}
  .asb-row{min-height:54px}
}
/* On a phone the bell is a 40px touch target like its neighbours (the phone pass sized them). */
@media (max-width:899px){.si-shell__bar--phone .asb-btn{width:40px;height:40px}}
/* 320px: bell, +, avatar and Sanity's menu, Drafts and search do not all fit. The round + steps aside
   (the same things are on Home and in the command palette), so the menu button stays. */
@media (max-width:340px){.si-shell__bar--phone .ash-new--round{display:none}}
@media (prefers-reduced-motion:reduce){.asb-panel{animation:none}.asb-btn{transition:none}.asb-row{transition:none}.asb-tab{transition:none}}
`;
