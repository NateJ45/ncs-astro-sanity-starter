// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Editor header: "Edited 8 minutes ago by Sam" and a History button
// =============================================================================
// A slim row at the top of a mapped document's form (the two-column editor's
// types: post, post, event, notice, page). It says how fresh the document is
// and gives one clear button to Sanity's own history panel, which Sanity calls
// "Review changes": a timeline of every change and who made it, where an
// earlier version can be looked at and restored. Nothing here rebuilds history.
//
// - The time is the document's own _updatedAt (draft if there is one) and
//   refreshes every minute. The name comes from Sanity's document change events (the
//   newest change's author) through its user store; with no name it is just the
//   time, and the current user's own edits read "by you".
// - The History button is the pane's onHistoryOpen / onHistoryClose (the same
//   handlers Sanity's own "Review changes" button uses), so it opens, closes and
//   scrolls exactly as Sanity's does, in every layout. It is disabled until the
//   document has been saved once, because a new one has no history yet.
// Rules: src/lib/studio-editor-polish.ts. Docs: docs/agent/studio-interface.md.
// =============================================================================

import { Component, useEffect, useState, type ReactNode } from 'react';
import { useCurrentUser } from 'sanity';
import { useEvents, useUser, useDocumentPane } from '../internals';
import { ClockIcon } from '@sanity/icons/Clock';
import { RestoreIcon } from '@sanity/icons/Restore';
import { editedLine, firstName } from '../../../lib/studio-editor-polish';

const HISTORY_INSPECTOR = 'sanity/structure/history';

/** Re-render every `ms`, so "8 minutes ago" keeps moving. */
function useNow(ms: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** The newest change's author id, from the document's change events, if they have loaded. */
function useLastAuthorId(): string | null {
  const { events } = useEvents();
  let newest: { author?: string; timestamp?: string } | null = null;
  for (const e of events ?? []) {
    if (!e.author) continue;
    if (!newest || (e.timestamp ?? '') > (newest.timestamp ?? '')) newest = e;
  }
  return newest?.author ?? null;
}

/**
 * The line with a name: looks the newest change's author up in Sanity's user
 * store: a first name, "you" for the current user, or none.
 */
function EditedWithName({ updatedAt, now }: { updatedAt: string | undefined; now: number }) {
  const authorId = useLastAuthorId();
  const me = useCurrentUser();
  const [user] = useUser(authorId ?? '');
  const who = !authorId ? null : me && me.id === authorId ? 'you' : firstName(user?.displayName);
  return <>{editedLine(updatedAt, now, who)}</>;
}

/** If the events or user store are not there (an older Studio, a harness), fall back to the time alone. */
class NameBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function EditorHeader({ updatedAt }: { updatedAt: string | undefined }) {
  const now = useNow(60_000);
  const { inspector, onHistoryOpen, onHistoryClose } = useDocumentPane();
  const historyOpen = inspector?.name === HISTORY_INSPECTOR;
  const saved = Boolean(updatedAt);
  const plain = editedLine(updatedAt, now, null);

  return (
    <div
      data-si-editor-header
      data-tour="editor-header"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px 16px',
        margin: '0 0 18px',
        padding: '0 0 12px',
        borderBottom: '1px solid var(--si-rule)',
      }}
    >
      <p
        style={{
          margin: 0,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          minWidth: 0,
          fontSize: 'calc(13.5px * var(--si-scale, 1))',
          lineHeight: 1.4,
          color: 'var(--si-muted)',
        }}
      >
        <ClockIcon aria-hidden style={{ flex: 'none', fontSize: 18 }} />
        <span>
          {saved ? (
            <NameBoundary fallback={plain}>
              <EditedWithName updatedAt={updatedAt} now={now} />
            </NameBoundary>
          ) : (
            'Not saved yet'
          )}
        </span>
      </p>
      <button
        type="button"
        data-tour="editor-history"
        onClick={() => (historyOpen ? onHistoryClose() : onHistoryOpen('status_line'))}
        disabled={!saved}
        aria-pressed={historyOpen}
        title="See every change, who made it, and go back to an earlier version"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          minHeight: 40,
          padding: '0 14px',
          borderRadius: 6,
          border: '1px solid var(--si-rule)',
          background: historyOpen ? 'var(--si-soft)' : 'transparent',
          color: 'var(--si-link)',
          font: 'inherit',
          fontSize: 'calc(13.5px * var(--si-scale, 1))',
          fontWeight: 600,
          cursor: saved ? 'pointer' : 'default',
          opacity: saved ? 1 : 0.55,
        }}
      >
        <RestoreIcon aria-hidden style={{ flex: 'none', fontSize: 18 }} />
        <span>History</span>
      </button>
    </div>
  );
}
