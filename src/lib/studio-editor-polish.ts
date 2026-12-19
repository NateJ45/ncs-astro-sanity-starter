// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Editor polish: the pure rules
// =============================================================================
// Four small things around saving and publishing in the Studio, kept free of
// React and the Sanity client so bare-Node tests (studio-editor-polish.test.ts)
// can check every rule:
//
//   1. "Edited 8 minutes ago by Sam" in the editor header (relativeTime,
//      editedLine, firstName).
//   2. The "Updating the website" status after a Publish: which build counts as
//      newer (isNewerBuild) and how the status moves (startWatch, applyPoll,
//      watchCopy). The site is statically built, so a publish shows up only
//      once a rebuild finishes; /build-info.json says when the live build ran.
//   3. Undo after Move to Trash or Unpublish (planUndoTrash, planUndoUnpublish),
//      built on the rules in studio-trash.ts. Restore uses `create`, never
//      `createOrReplace`, so it can never overwrite something made since.
//   4. Which document types are worth a status at all (showsOnSite).
// Docs: docs/agent/studio-editor-polish.md.
// =============================================================================

import { STAFF_TYPE, WEEK_TYPE } from './studio-kit.ts';
import { TRASH_TYPE, publishedId, snapshot } from './studio-trash.ts';

type Doc = Record<string, any>;

// -----------------------------------------------------------------------------
// "Edited 8 minutes ago by Sam"
// -----------------------------------------------------------------------------

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "just now", "8 minutes ago", "3 hours ago", "yesterday", "5 days ago", or a date. */
export function relativeTime(iso: string | undefined | null, now: number): string | null {
  if (!iso) return null;
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return null;
  const diff = Math.max(0, now - then); // a clock a little behind never says "in the future"
  if (diff < MINUTE) return 'just now';
  if (diff < HOUR) {
    const m = Math.floor(diff / MINUTE);
    return m === 1 ? '1 minute ago' : `${m} minutes ago`;
  }
  if (diff < DAY) {
    const h = Math.floor(diff / HOUR);
    return h === 1 ? '1 hour ago' : `${h} hours ago`;
  }
  if (diff < 2 * DAY) return 'yesterday';
  if (diff < 14 * DAY) return `${Math.floor(diff / DAY)} days ago`;
  return `on ${new Date(then).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })}`;
}

/** The first word of a display name ("Sam Smith" becomes "Sam"). */
export function firstName(displayName: string | undefined | null): string | null {
  const first = displayName?.trim().split(/\s+/)[0];
  return first || null;
}

/**
 * The header line. `who` is a first name, "you", or null when it is not known,
 * in which case the line is just the time.
 */
export function editedLine(
  iso: string | undefined | null,
  now: number,
  who: string | null,
): string | null {
  const when = relativeTime(iso, now);
  if (!when) return null;
  const base = `Edited ${when}`;
  return who ? `${base} by ${who}` : base;
}

// -----------------------------------------------------------------------------
// "Published. Updating the website..."
// -----------------------------------------------------------------------------

/** How often the build time is checked, and when to give up. */
export const POLL_MS = 20_000;
export const GIVE_UP_MS = 12 * MINUTE;
/** Failed checks in a row before the calm fallback wording is used. */
export const MAX_FAILURES = 2;
/**
 * The typical time from Publish to live, in minutes: the deploy workflow runs
 * about two minutes (ten recent runs, 111 to 134 seconds, one at 306), plus the
 * moment the webhook takes to start it.
 */
export const TYPICAL_MINUTES = 2;

/**
 * A build must be stamped at least this long after the publish to count as ours. The site
 * stamps /build-info.json LATE in a build (src/pages/build-info.json.ts, a PORTABLE file), and
 * a deploy runs about two minutes, so a stamp within this gap of a publish comes from a build
 * that was already running when the publish happened: it does not hold that publish. This is
 * what made a second publish, a minute after the first, read "Live" when the first one's
 * build landed (E12). The cost, a very fast build reading Live one poll later, is harmless.
 */
export const BUILD_STAMP_GAP_MS = 45_000;

/** The moment of a publish: the server's own timestamp when it is readable, else this computer's clock. */
export function publishMoment(serverTime: string | null | undefined, now: number): number {
  const t = serverTime ? Date.parse(serverTime) : NaN;
  return Number.isNaN(t) ? now : t;
}

/** 'remove' is a document taken off the website (so the words are not "Published"). */
export type WatchKind = 'publish' | 'remove';

export type WatchState =
  | { phase: 'idle' }
  | {
      phase: 'updating';
      /** When the latest publish happened (ms). */
      since: number;
      /** The build time seen when that publish happened, if it could be read. */
      baseline: string | null;
      failures: number;
      kind?: 'remove';
    }
  | { phase: 'live'; since: number; kind?: 'remove' }
  | { phase: 'unsure'; since: number; kind?: 'remove' };

/** A publish just happened. Several in a row share one status: the newest wins. */
export function startWatch(
  prev: WatchState,
  now: number,
  baseline: string | null = null,
  kind: WatchKind = 'publish',
): WatchState {
  const keep = prev.phase === 'updating' ? prev.baseline : null;
  return {
    phase: 'updating',
    since: now,
    baseline: baseline ?? keep,
    failures: 0,
    ...(kind === 'remove' ? { kind } : {}),
  };
}

/**
 * Is this build newer than the publish? It must be stamped BUILD_STAMP_GAP_MS after the
 * publish time AND later than the build that was live when the publish happened. The second
 * check is what keeps a Studio computer whose clock runs a little slow from
 * calling the old build "new".
 */
export function isNewerBuild(
  builtAt: string | null | undefined,
  since: number,
  baseline?: string | null,
): boolean {
  if (!builtAt) return false;
  const built = new Date(builtAt).getTime();
  if (Number.isNaN(built)) return false;
  if (built < since + BUILD_STAMP_GAP_MS) return false;
  if (baseline) {
    const base = new Date(baseline).getTime();
    if (!Number.isNaN(base) && built <= base) return false;
  }
  return true;
}

/**
 * Fold one check of /build-info.json into the state. `builtAt` is null when it
 * could not be read at all.
 */
export function applyPoll(state: WatchState, builtAt: string | null, now: number): WatchState {
  if (state.phase !== 'updating') return state;
  if (builtAt === null) {
    const failures = state.failures + 1;
    return failures >= MAX_FAILURES
      ? { phase: 'unsure', since: state.since, ...(state.kind ? { kind: state.kind } : {}) }
      : { ...state, failures };
  }
  if (isNewerBuild(builtAt, state.since, state.baseline)) {
    return { phase: 'live', since: state.since, ...(state.kind ? { kind: state.kind } : {}) };
  }
  if (now - state.since >= GIVE_UP_MS) {
    return { phase: 'unsure', since: state.since, ...(state.kind ? { kind: state.kind } : {}) };
  }
  return { ...state, failures: 0 };
}

export interface WatchCopy {
  status: 'info' | 'success';
  title: string;
  body: string;
  /** True when the "View it" link belongs in the toast. */
  link: boolean;
}

/** The words for each phase. Null while idle. */
export function watchCopy(state: WatchState): WatchCopy | null {
  if (state.phase !== 'idle' && state.kind === 'remove') {
    if (state.phase === 'updating') {
      return {
        status: 'info',
        title: 'Taken off. Updating the website...',
        body: `This usually takes about ${TYPICAL_MINUTES} minutes. This note changes when it is done.`,
        link: false,
      };
    }
    if (state.phase === 'live') {
      return {
        status: 'success',
        title: 'Off the website',
        body: 'Visitors no longer see it.',
        link: false,
      };
    }
    return {
      status: 'info',
      title: 'Taken off',
      body: 'Usually gone from the website within a few minutes.',
      link: false,
    };
  }
  switch (state.phase) {
    case 'updating':
      return {
        status: 'info',
        title: 'Published. Updating the website...',
        body: `This usually takes about ${TYPICAL_MINUTES} minutes. This note changes when it is done.`,
        link: false,
      };
    case 'live':
      return {
        status: 'success',
        title: 'Live on the website',
        body: 'Your change is on the website now.',
        link: true,
      };
    case 'unsure':
      return {
        status: 'info',
        title: 'Published',
        body: 'Usually live within a few minutes.',
        link: false,
      };
    default:
      return null;
  }
}

/** Polling pauses while the tab is hidden and picks up again when it is shown. */
export function shouldPoll(state: WatchState, visible: boolean): boolean {
  return state.phase === 'updating' && visible;
}

// Document types that never reach the website, so a publish needs no status.
const NOT_ON_SITE = new Set<string>([TRASH_TYPE, WEEK_TYPE, STAFF_TYPE]);

/** Does publishing this type change the website (every published type rebuilds it)? */
export function showsOnSite(type: string): boolean {
  return !NOT_ON_SITE.has(type);
}

// -----------------------------------------------------------------------------
// Undo
// -----------------------------------------------------------------------------

export interface UndoPlan {
  /** Documents to `create`, published first. */
  create: Doc[];
  /** Ids to delete in the same transaction. */
  remove: string[];
}

/**
 * Undo "Move to Trash": write the published copy and the unpublished changes
 * back under their own ids. The Trash record(s) for it are removed by the
 * caller, which looks their ids up (they are created without a fixed id).
 */
export function planUndoTrash(
  id: string,
  published: Doc | null | undefined,
  draft: Doc | null | undefined,
): UndoPlan {
  const pub = publishedId(id);
  if (!published && !draft) throw new Error('There is nothing to put back.');
  const create: Doc[] = [];
  if (published) create.push(snapshot(published, pub));
  if (draft) create.push(snapshot(draft, `drafts.${pub}`));
  return { create, remove: [] };
}

/**
 * Undo "Unpublish": write the published copy back. Unpublish leaves a draft;
 * when there was none before, that draft is only a copy, so it is removed so
 * the document does not come back marked as having changes.
 */
export function planUndoUnpublish(
  id: string,
  published: Doc | null | undefined,
  hadDraft: boolean,
): UndoPlan {
  const pub = publishedId(id);
  if (!published) throw new Error('There is nothing to put back.');
  return {
    create: [snapshot(published, pub)],
    remove: hadDraft ? [] : [`drafts.${pub}`],
  };
}

/** How long the Undo toast stays up. */
export const UNDO_MS = 8000;

// -----------------------------------------------------------------------------
// The top Publish button when it cannot be pressed (E2)
// -----------------------------------------------------------------------------

/** What the document looks like, so the hint can tell "nothing new" from "something is wrong". */
export interface PublishHintContext {
  /** A draft (unpublished changes) exists. */
  hasDraft: boolean;
  /** A published copy exists. */
  published: boolean;
  /** A validation error is blocking Publish. */
  hasErrors: boolean;
}

/**
 * The short reason shown beside a Publish button that cannot be pressed, from the
 * words on Sanity's own footer button and (when known) what the document looks like.
 * "Not ready to publish yet" is only for a real validation error: right after a
 * Publish, or any time there is simply nothing new, it says so in calm words.
 * "Publishing..." needs no reason (the label says it).
 */
export function publishHint(
  label: string,
  disabled: boolean,
  ctx?: PublishHintContext,
): string | null {
  if (!disabled) return null;
  const l = label.trim().toLowerCase();
  if (l.startsWith('publishing')) return null;
  if (ctx) {
    // Nothing waiting comes first: a live page with an old gap in it (a section missing a
    // field) has nothing to publish, so "Not ready" would be the wrong thing to say.
    if (!ctx.hasDraft)
      return ctx.published ? 'Up to date on the website' : 'Nothing new to publish';
    if (ctx.hasErrors) return 'Not ready to publish yet';
    // A draft with no error: Sanity is still checking it, or has not caught up with a Publish.
    return 'Checking your changes';
  }
  if (l === 'published') return 'Nothing new to publish';
  return 'Not ready to publish yet';
}

// -----------------------------------------------------------------------------
// "Take off the website": the Unpublish
// -----------------------------------------------------------------------------
// Sanity's own Unpublish never shows while the Studio is on its "Drafts" view, the only view the
// site uses, so this stands in for it. Pages keep Archive (which does the same job and can be
// undone); a one-of-a-kind page (Home, About, settings) is never taken off.

/** Can this document be taken off the website from its actions menu? */
export function canTakeOff(
  type: string,
  hasPublished: boolean,
  opts: { singletons: ReadonlySet<string>; pageTypes: ReadonlySet<string>; liveEdit?: boolean },
): boolean {
  if (!hasPublished || opts.liveEdit) return false;
  if (!showsOnSite(type)) return false;
  if (opts.singletons.has(type) || opts.pageTypes.has(type)) return false;
  return true;
}

/** The Actions API call that removes the published copy and keeps the words as a draft. */
export function takeOffRequest(id: string) {
  const pub = publishedId(id);
  return {
    actionType: 'sanity.action.document.unpublish' as const,
    draftId: `drafts.${pub}`,
    publishedId: pub,
  };
}
