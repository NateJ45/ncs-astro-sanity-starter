// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// Studio notifications: the rules behind the top bar's bell
// =============================================================================
// Pure functions, no Sanity, no React, no network and no clock (today comes in as `now`),
// so they are unit tested (studio-notifications.test.ts). The bell itself and the quiet
// reads that feed it are src/sanity/interface/shell/NotificationBell.tsx.
//
// What becomes a notification:
//   - the website's last update: going live, live (for a day), or failed;
//   - form messages still marked New, and RSVP counts;
//   - whatever the site's own sources say (bell.sources in studioInterface.config.ts).
//
// Each notification has a stable `id`, so the same fact never shows twice and a "read" tick
// sticks. Facts with no timestamp of their own (an RSVP count) take the moment
// this browser first saw them (`firstSeen`), so they sit in Today when they are new.
// "Read" is per browser: a cut-off time ("Mark all read") plus single ids.
// =============================================================================

export type NoteKind = 'deploy' | 'message' | 'rsvp' | 'site';

/** Where a click goes: a Studio tool by name. */
export interface Notification {
  id: string;
  kind: NoteKind;
  /** Short, one line. */
  title: string;
  /** ISO time the thing happened, or when this browser first saw it. */
  at: string;
  /** The Studio tool to open. */
  tool: string;
  /** True when `at` was taken from `firstSeen` (the caller should remember it). */
  inferred: boolean;
  /** Reads as a problem (a failed update). */
  urgent: boolean;
}

export interface DeployInput {
  configured: boolean;
  state: 'ok' | 'failed' | 'running' | 'unknown';
  /** When the newest run finished or started, ISO. */
  at?: string | null;
}
export interface MessageInput {
  key: string;
  from: string;
  form: string;
  receivedAt: string;
  status: string;
}
export interface RsvpInput {
  key: string;
  name: string;
  replies: number;
}

/** One line from a site's own source (bell.sources in its config). */
export interface SiteNoteInput {
  id: string;
  title: string;
  at?: string | null;
  tool: string;
  urgent?: boolean;
}

export interface NoteInputs {
  /** Date.now() */
  now: number;
  /** Each source is null or undefined when it is off, not allowed or failed to read. */
  deploy?: DeployInput | null;
  messages?: readonly MessageInput[] | null;
  rsvps?: readonly RsvpInput[] | null;
  /** The site's own sources, by source id. */
  site?: Readonly<Record<string, readonly SiteNoteInput[] | null>>;
  /** id -> ISO time this browser first saw it. */
  firstSeen?: Readonly<Record<string, string>>;
}

/** The most notifications the bell lists. */
export const MAX_NOTES = 30;
/** Per source, so a flood of messages cannot push everything else out. */
const PER_SOURCE = 5;
/** A finished, successful update is only news for this long. */
const LIVE_NEWS_MS = 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const valid = (iso: string | null | undefined): iso is string =>
  typeof iso === 'string' && !Number.isNaN(Date.parse(iso));

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Trim a name so one line stays one line. */
const clip = (s: string, max = 40) => {
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}...` : t;
};

/** Merge every source into one list, newest first, one row per id. */
export function buildNotifications(input: NoteInputs): Notification[] {
  const seen = input.firstSeen ?? {};
  const nowIso = new Date(input.now).toISOString();
  const out: Notification[] = [];
  const add = (n: Omit<Notification, 'at' | 'inferred'> & { at?: string | null }): void => {
    const own = valid(n.at) ? n.at : null;
    const at = own ?? seen[n.id] ?? nowIso;
    out.push({ ...n, at, inferred: own === null });
  };

  const d = input.deploy;
  if (d?.configured) {
    const at = valid(d.at) ? d.at : null;
    if (d.state === 'failed') {
      add({
        id: `deploy:failed:${at ?? ''}`,
        kind: 'deploy',
        title: 'The website update did not go through',
        at,
        tool: 'home',
        urgent: true,
      });
    } else if (d.state === 'running') {
      add({
        id: `deploy:running:${at ?? ''}`,
        kind: 'deploy',
        title: 'The website is going live',
        at,
        tool: 'home',
        urgent: false,
      });
    } else if (d.state === 'ok' && at && input.now - Date.parse(at) < LIVE_NEWS_MS) {
      add({
        id: `deploy:ok:${at}`,
        kind: 'deploy',
        title: 'The website is live with your changes',
        at,
        tool: 'home',
        urgent: false,
      });
    }
  }

  for (const m of (input.messages ?? []).filter((x) => x.status === 'new').slice(0, PER_SOURCE)) {
    add({
      id: `message:${m.key}`,
      kind: 'message',
      title: `New message from ${clip(m.from || 'someone')}`,
      at: m.receivedAt,
      tool: 'messages',
      urgent: false,
    });
  }

  for (const e of (input.rsvps ?? []).filter((x) => x.replies > 0).slice(0, PER_SOURCE)) {
    add({
      id: `rsvp:${e.key}:${e.replies}`,
      kind: 'rsvp',
      title: `${plural(e.replies, 'RSVP', 'RSVPs')} for ${clip(e.name, 32)}`,
      at: null,
      tool: 'rsvps',
      urgent: false,
    });
  }

  for (const [source, rows] of Object.entries(input.site ?? {})) {
    for (const r of (rows ?? []).slice(0, PER_SOURCE)) {
      add({
        id: `site:${source}:${r.id}`,
        kind: 'site',
        title: clip(r.title, 80),
        at: r.at,
        tool: r.tool,
        urgent: r.urgent ?? false,
      });
    }
  }

  // One row per id (the first wins), newest first, capped.
  const byId = new Map<string, Notification>();
  for (const n of out) if (!byId.has(n.id)) byId.set(n.id, n);
  return [...byId.values()]
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || a.id.localeCompare(b.id))
    .slice(0, MAX_NOTES);
}

/** The ids whose time was inferred and is not remembered yet (the caller stores them). */
export function newFirstSeen(
  notes: readonly Notification[],
  firstSeen: Readonly<Record<string, string>>,
): Record<string, string> {
  const add: Record<string, string> = {};
  for (const n of notes) if (n.inferred && !(n.id in firstSeen)) add[n.id] = n.at;
  return add;
}

/** Forget first-seen times for ids that are no longer listed, so the store stays small. */
export function pruneFirstSeen(
  firstSeen: Readonly<Record<string, string>>,
  notes: readonly Notification[],
): Record<string, string> {
  const live = new Set(notes.map((n) => n.id));
  return Object.fromEntries(Object.entries(firstSeen).filter(([id]) => live.has(id)));
}

// -----------------------------------------------------------------------------
// Read state (per browser)
// -----------------------------------------------------------------------------

export interface SeenState {
  /** Everything at or before this ISO time counts as read ("Mark all read"). */
  before: string;
  /** Single notifications read by clicking them. */
  ids: string[];
}

/** Ids kept; older ones fall off (their notifications are long gone). */
const MAX_SEEN_IDS = 200;

/**
 * Read the stored state. Anything unreadable gives a fresh state in which the last three days
 * count as already read, so a first visit does not open with a pile of old messages.
 */
export function parseSeen(raw: string | null | undefined, now: number): SeenState {
  const fresh: SeenState = { before: new Date(now - 3 * DAY_MS).toISOString(), ids: [] };
  if (!raw) return fresh;
  try {
    const v = JSON.parse(raw) as Partial<SeenState> | null;
    if (!v || typeof v !== 'object' || !valid(v.before)) return fresh;
    const ids = Array.isArray(v.ids) ? v.ids.filter((x): x is string => typeof x === 'string') : [];
    return { before: v.before, ids: ids.slice(-MAX_SEEN_IDS) };
  } catch {
    return fresh;
  }
}

export const isUnread = (n: Notification, seen: SeenState): boolean =>
  Date.parse(n.at) > Date.parse(seen.before) && !seen.ids.includes(n.id);

export const unreadCount = (notes: readonly Notification[], seen: SeenState): number =>
  notes.reduce((c, n) => c + (isUnread(n, seen) ? 1 : 0), 0);

export function markRead(seen: SeenState, id: string): SeenState {
  if (seen.ids.includes(id)) return seen;
  return { ...seen, ids: [...seen.ids, id].slice(-MAX_SEEN_IDS) };
}

/** Everything listed now, and anything older, is read. Later arrivals stay unread. */
export function markAllRead(
  seen: SeenState,
  notes: readonly Notification[],
  now: number,
): SeenState {
  const newest = notes.reduce((t, n) => Math.max(t, Date.parse(n.at)), 0);
  return { before: new Date(Math.max(now, newest)).toISOString(), ids: [] };
}

/** The count on the badge: "9+" past nine, empty at zero. */
export const badgeText = (n: number): string => (n <= 0 ? '' : n > 9 ? '9+' : String(n));

// -----------------------------------------------------------------------------
// Presentation
// -----------------------------------------------------------------------------

export interface NoteGroups {
  today: Notification[];
  earlier: Notification[];
}

/** Today (the same calendar day in this browser) and Earlier. Order is kept. */
export function groupByDay(notes: readonly Notification[], now: number): NoteGroups {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const cut = start.getTime();
  return {
    today: notes.filter((n) => Date.parse(n.at) >= cut),
    earlier: notes.filter((n) => Date.parse(n.at) < cut),
  };
}

/** "now", "5m", "3h", "Yesterday", "4d", "3w". Short enough for a narrow row. */
export function shortAgo(iso: string, now: number): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '';
  const mins = Math.max(0, Math.floor((now - t) / 60_000));
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 14) return `${days}d`;
  return `${Math.floor(days / 7)}w`;
}

/** Spoken label for the bell button. */
export const bellLabel = (unread: number): string =>
  unread > 0 ? `Notifications, ${unread} unread` : 'Notifications';

/** Never poll faster than this. */
export const MIN_POLL_MS = 60_000;
