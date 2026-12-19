// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// "Published. Updating the website..." then "Live on the website"
// =============================================================================
// The site is statically built, so a Publish shows on the website only after a
// rebuild (CLAUDE.md rule 6). After a publish this keeps ONE calm toast up:
//
//   Published. Updating the website...   (info, stays until it has news)
//   Live on the website  [View it]       (when /build-info.json is newer)
//   Published. Usually live within a few minutes.   (if the check cannot be read)
//
// It looks at /build-info.json (same origin as the embedded Studio) every 20
// seconds, stops after 12 minutes, pauses while the tab is hidden and checks
// straight away when the tab comes back. Several publishes in a row share the
// one toast (same toast id); the link goes to the newest one.
//
// With the shell on the page, its card (shell/PublishMoment.tsx) draws the same news as three
// labelled steps and a picture of the page, and no toast is pushed.
//
// This is module state, not React state, on purpose: the document pane that
// pressed Publish can close long before the site is live. The rules are in
// src/lib/studio-editor-polish.ts (unit tested); this file only does the timing
// and the drawing. The kit's own "Published" note is switched off in
// kit.config.ts (features.publishNote) so there is a single message, and the
// kit's PUBLISHED_EVENT is sent from here so Home and the navbar re-check.
// =============================================================================

import type { ReactNode } from 'react';
import {
  GIVE_UP_MS,
  POLL_MS,
  publishMoment,
  applyPoll,
  shouldPoll,
  startWatch,
  watchCopy,
  type WatchCopy,
  type WatchKind,
  type WatchState,
} from '../../../lib/studio-editor-polish';
import { PUBLISHED_EVENT } from '../../kit/shared';
import { KitToastBody } from '../../kit/ui';

/** What the toast needs from Sanity UI's useToast(). */
export type PushToast = (params: {
  id?: string;
  status?: 'error' | 'warning' | 'success' | 'info';
  title?: ReactNode;
  description?: ReactNode;
  duration?: number;
  closable?: boolean;
}) => string;

const TOAST_ID = 'ncs-studio-publish-status';
/** The "Live" note tidies itself away after a minute. */
const LIVE_TOAST_MS = 60_000;

let state: WatchState = { phase: 'idle' };
let push: PushToast | null = null;
let viewUrl: string | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let listening = false;
/** The document the current watch is about, so a Trash or take-off can cancel it. */
let watchedId: string | null = null;
/** Publishes already reported (id -> published revision): one publish gets one note, once. */
const reported = new Map<string, string>();
/** A check is in flight: another trigger (timer, tab coming back) must not start a second. */
let checking = false;

/** The build time the website reports, or null when it cannot be read. */
async function readBuiltAt(): Promise<string | null> {
  try {
    const res = await fetch(`/build-info.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const json = (await res.json()) as { builtAt?: unknown };
    return typeof json.builtAt === 'string' ? json.builtAt : null;
  } catch {
    return null;
  }
}

// -----------------------------------------------------------------------------
// What the shell's card draws
// -----------------------------------------------------------------------------

export interface PublishNote {
  /** Goes up by one for each publish, so the card starts again. */
  n: number;
  phase: 'updating' | 'live' | 'unsure';
  kind: WatchKind;
  copy: WatchCopy;
  /** The page's address, or null when it has no page of its own. */
  url: string | null;
  /** The same page on this origin, fresh past any cache, for its picture. */
  path: string | null;
}

let note: PublishNote | null = null;
let publishes = 0;
const listeners = new Set<() => void>();
function setNote(next: PublishNote | null) {
  note = next;
  listeners.forEach((l) => l());
}
export const publishNote = () => note;
export function subscribePublish(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
/** Hides the card. The watch goes on, so it can come back with the news. */
export const dismissPublishNote = () => setNote(null);

function draw() {
  const copy = watchCopy(state);
  if (!copy || !push || state.phase === 'idle') return;
  if (listeners.size) {
    const url = copy.link ? viewUrl : null;
    const path = url ? `${new URL(url, window.location.origin).pathname}?seen=${Date.now()}` : null;
    setNote({ n: publishes, phase: state.phase, kind: state.kind ?? 'publish', copy, url, path });
    return;
  }
  const live = copy.link && viewUrl;
  push({
    id: TOAST_ID,
    status: copy.status,
    title: copy.title,
    description: (
      <KitToastBody>
        <span>{copy.body}</span>
        {live ? (
          <>
            {' '}
            <a href={viewUrl ?? '#'} target="_blank" rel="noopener noreferrer">
              View it
              <span className="ui-sr"> (opens in a new tab)</span>
            </a>
          </>
        ) : null}
      </KitToastBody>
    ),
    // Waiting stays up until it has news; the news tidies itself away.
    duration:
      state.phase === 'updating' ? undefined : state.phase === 'live' ? LIVE_TOAST_MS : 30_000,
    closable: true,
  });
}

function stopTimer() {
  if (timer) clearTimeout(timer);
  timer = null;
}

function visible(): boolean {
  return typeof document === 'undefined' || document.visibilityState !== 'hidden';
}

function schedule() {
  stopTimer();
  if (!shouldPoll(state, visible())) return;
  timer = setTimeout(() => void check(), POLL_MS);
}

async function check() {
  stopTimer();
  if (state.phase !== 'updating' || checking) return;
  checking = true;
  let builtAt: string | null;
  try {
    builtAt = await readBuiltAt();
  } finally {
    checking = false;
  }
  // The watch may have been cancelled or replaced while the request was out.
  if (state.phase !== 'updating') return;
  const next = applyPoll(state, builtAt, Date.now());
  const changed = next.phase !== state.phase;
  state = next;
  if (changed) {
    draw();
    // Home and the navbar line look again now the site has caught up.
    if (next.phase === 'live') window.dispatchEvent(new Event(PUBLISHED_EVENT));
  }
  schedule();
}

function onVisibility() {
  if (!visible()) {
    stopTimer();
  } else if (state.phase === 'updating') {
    void check(); // look straight away on coming back
  }
}

/**
 * A document that appears on the website was just published. `url` is its
 * public address (null for something with no page of its own, which then has no
 * "View it").
 */
export function reportPublish(
  toastPush: PushToast,
  url: string | null,
  /** The published copy's own _updatedAt (server time), so a slow or fast computer clock cannot mislead the check. */
  publishedAt?: string | null,
  /** Which document and revision this is, so the same publish is never announced twice. */
  meta?: { id?: string; rev?: string | null; kind?: WatchKind },
) {
  if (meta?.id && meta.rev) {
    if (reported.get(meta.id) === meta.rev) return;
    reported.set(meta.id, meta.rev);
  }
  publishes += 1;
  watchedId = meta?.id ?? null;
  push = toastPush;
  viewUrl = meta?.kind === 'remove' ? null : url; // the newest publish's page; null means no link
  if (!listening && typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibility);
    listening = true;
  }
  // Home and the navbar line re-check soon after a Publish (kit PUBLISHED_EVENT).
  window.dispatchEvent(new Event(PUBLISHED_EVENT));
  const now = publishMoment(publishedAt, Date.now());
  state = startWatch(state, now, null, meta?.kind ?? 'publish');
  draw();
  // The build that is live right now: the new one must be later than it.
  void readBuiltAt().then((baseline) => {
    if (state.phase !== 'updating' || state.since !== now) return; // a newer publish took over
    state = { ...state, baseline: state.baseline ?? baseline };
    schedule();
  });
}

/**
 * A document was moved to Trash or taken off the website: if the current note is about it,
 * drop the note, so "Live on the website. View it" never appears for something that is gone.
 */
export function cancelPublishWatch(id: string) {
  const pub = id.replace(/^drafts\./, '');
  reported.delete(pub);
  if (watchedId !== pub || state.phase === 'idle') return;
  stopTimer();
  state = { phase: 'idle' };
  watchedId = null;
  viewUrl = null;
  if (note) return setNote(null);
  // Replace the toast with an empty one that closes at once (Sanity UI has no close call).
  push?.({ id: TOAST_ID, status: 'info', title: '', duration: 1, closable: true });
}

/** For tests and the harness: where things stand and when it gives up. */
export const publishWatchDebug = {
  get state() {
    return state;
  },
  giveUpMs: GIVE_UP_MS,
};
