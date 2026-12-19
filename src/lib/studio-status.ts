// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand (the words)
// Where a document stands, in one status language for the whole Studio.
// The pill that draws it is src/sanity/interface/ui/status.tsx.

export type DocState =
  | 'live'
  | 'changes'
  | 'draft'
  | 'scheduled'
  | 'ended'
  | 'archived'
  | 'archivedPending'
  | 'archivedEdits'
  | 'restorePending';

export const STATE_LABELS: Record<DocState, string> = {
  live: 'Live',
  changes: 'Changes',
  draft: 'Draft',
  scheduled: 'Scheduled',
  ended: 'Ended',
  archived: 'Archived',
  archivedPending: 'Archived, not published yet',
  archivedEdits: 'Archived, changes not published',
  restorePending: 'Restored, not published yet',
};

/** What each state means, for the pill's hover hint. */
export const STATE_HINTS: Record<DocState, string> = {
  live: 'On the website, nothing waiting',
  changes: 'On the website, with changes not published yet',
  draft: 'Not on the website yet',
  scheduled: 'Goes live by itself at the time set. The Publish button still publishes it now.',
  ended: 'Past its end date',
  archived: 'Taken off the website and kept here',
  archivedPending: 'Archived, but still on the website until you publish',
  archivedEdits: 'Archived and off the website. Your latest changes are saved but not published.',
  restorePending: 'Back in the editor, but still off the website until you publish',
};

/**
 * "Scheduled for Sun, Dec 20, 9:00 AM": the pill's words for a future publish time. `timeZone`
 * is for tests; in the Studio it is the editor's own time zone.
 */
export function scheduledLabel(publishAt: string, timeZone?: string): string {
  return `Scheduled for ${new Date(publishAt).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    ...(timeZone ? { timeZone } : {}),
  })}`;
}

/**
 * Where a document stands, from what a query returns: whether a published copy
 * exists, whether a draft exists, and an optional publish-at or end date.
 *
 * Archiving: decide from the PUBLISHED copy first. If it is archived it is already off the
 * website (the site is built from published data), whatever the draft says. Only a draft that
 * is archived while the published copy is not is "pending".
 */
export function docStatus(input: {
  published: boolean;
  draft: boolean;
  publishAt?: string | null;
  endsAt?: string | null;
  /** The published copy is archived (it is off the website). */
  archivedPublished?: boolean;
  /** The draft is archived. */
  archivedDraft?: boolean;
  now?: number;
}): DocState {
  const now = input.now ?? Date.now();
  // A future publish time wins: the editor has set a plan, and the pill says when.
  if (input.publishAt && Date.parse(input.publishAt) > now && input.draft) return 'scheduled';
  const pubArchived = input.published && input.archivedPublished === true;
  const draftArchived = input.draft && input.archivedDraft === true;
  if (pubArchived) {
    if (!input.draft) return 'archived';
    // A draft that un-archives it is a restore waiting to be published.
    return draftArchived ? 'archivedEdits' : 'restorePending';
  }
  if (draftArchived) return input.published ? 'archivedPending' : 'archived';
  if (input.published && input.endsAt && Date.parse(input.endsAt) < now) return 'ended';
  if (input.published && input.draft) return 'changes';
  if (input.published) return 'live';
  return 'draft';
}

/**
 * Home's "Needs you" list (src/lib/studio-needs.ts) also says why a row is there, in the
 * same pill: a Checkup finding, a person waiting, or sign-ups for an event.
 */
export type NeedState = 'fix' | 'look' | 'new' | 'signups';

export const NEED_LABELS: Record<NeedState, string> = {
  fix: 'Needs a fix',
  look: 'Worth a look',
  new: 'New message',
  signups: 'Sign-ups',
};

export const NEED_HINTS: Record<NeedState, string> = {
  fix: 'The Checkup found something broken or missing',
  look: 'The Checkup suggests a small improvement',
  new: 'Someone sent this through a website form',
  signups: 'People have signed up for this event',
};
