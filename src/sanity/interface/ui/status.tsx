// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand (the words and colours)
// =============================================================================
// One status language for the whole Studio
// =============================================================================
// Every list, table, card and editor header that says where a document stands
// uses this pill, so "Live", "Draft", "Changes" and "Scheduled" look and read
// the same everywhere (the pattern CMSs like Webflow and Framer use):
//
//   live       published, nothing waiting           (green)
//   changes    published, with unpublished changes  (amber)
//   draft      never published                      (outline in the accent)
//   scheduled  set to go live by itself later       (blue)
//   ended      past its end date, still showing     (grey)
//
// docStatus() works the state out from what a query already has, so callers
// never decide it themselves. TonePill draws any other status (the website's
// Live / Updating) on the same five tones. NeedPill draws Home's "Needs you" reasons (Needs a fix,
// Worth a look, New message, Request, Sign-ups) in the same shape.
// =============================================================================
import type { CSSProperties } from 'react';
import {
  NEED_HINTS,
  NEED_LABELS,
  scheduledLabel,
  STATE_HINTS,
  STATE_LABELS,
  type DocState,
  type NeedState,
} from '../../../lib/studio-status';

export {
  docStatus,
  scheduledLabel,
  STATE_HINTS,
  STATE_LABELS,
  type DocState,
} from '../../../lib/studio-status';
export { NEED_HINTS, NEED_LABELS, type NeedState } from '../../../lib/studio-status';

interface Tone {
  fg: string;
  bg: string;
  border: string;
  /** Draw the dot as a ring (a draft: not on the website). */
  hollow?: boolean;
}

/**
 * The six tones, and only these. Their colors are --si-<tone>-* variables, light and dark,
 * chosen to read at AA for 12.5px bold text (src/lib/studio-interface-palette.ts).
 *
 *   ok      all is well           (green)
 *   warn    worth a look, waiting (amber)
 *   alert   needs fixing now      (solid)
 *   info    news, a person asked  (blue)
 *   quiet   finished, put away    (grey)
 *   draft   not on the website    (outline, hollow dot)
 */
export type PillTone = 'ok' | 'warn' | 'alert' | 'info' | 'quiet' | 'draft';

const tone = (name: PillTone, hollow = false): Tone => ({
  fg: `var(--si-${name}-fg)`,
  bg: `var(--si-${name}-bg)`,
  border: `var(--si-${name}-bd)`,
  ...(hollow ? { hollow } : {}),
});
const TONE: Record<PillTone, Tone> = {
  ok: tone('ok'),
  warn: tone('warn'),
  alert: tone('alert'),
  info: tone('info'),
  quiet: tone('quiet'),
  draft: tone('draft', true),
};

const TONES: Record<DocState, Tone> = {
  live: TONE.ok,
  changes: TONE.warn,
  draft: TONE.draft,
  scheduled: TONE.info,
  ended: TONE.quiet,
  archived: TONE.quiet,
  archivedPending: TONE.warn,
  archivedEdits: TONE.warn,
  restorePending: TONE.warn,
};

// Home's "Needs you" reasons, on the same tones.
const NEED_TONES: Record<NeedState, Tone> = {
  fix: TONE.alert,
  look: TONE.warn,
  new: TONE.info,
  signups: TONE.ok,
};

function Pill({
  tone,
  label,
  hint,
  style,
}: {
  tone: Tone;
  label: string;
  hint: string;
  style?: CSSProperties;
}) {
  return (
    <span
      title={hint}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        height: 22,
        padding: '0 9px',
        borderRadius: 999,
        border: `1px solid ${tone.border}`,
        background: tone.bg,
        color: tone.fg,
        fontSize: 'calc(12.5px * var(--si-scale, 1))',
        fontWeight: 650,
        lineHeight: 1,
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      <span
        aria-hidden
        style={{
          width: 7,
          height: 7,
          borderRadius: '50%',
          background: tone.hollow ? 'transparent' : tone.fg,
          border: tone.hollow ? `1.5px solid ${tone.fg}` : 'none',
        }}
      />
      {label}
    </span>
  );
}

export function StatusPill({
  state,
  style,
  scheduledAt,
}: {
  state: DocState;
  style?: CSSProperties;
  /** The publish-at time, so a scheduled pill says when ("Scheduled for Sun, Dec 20, 9:00 AM"). */
  scheduledAt?: string | null;
}) {
  const label =
    state === 'scheduled' && scheduledAt ? scheduledLabel(scheduledAt) : STATE_LABELS[state];
  return <Pill tone={TONES[state]} label={label} hint={STATE_HINTS[state]} style={style} />;
}

/**
 * Any other status on a Studio surface (the website's Live / Updating / Update failed,
 * a setup step, an account): pick a tone, never a new colour.
 */
export function TonePill({
  tone,
  label,
  hint,
  style,
}: {
  tone: PillTone;
  label: string;
  hint?: string;
  style?: CSSProperties;
}) {
  return <Pill tone={TONE[tone]} label={label} hint={hint ?? label} style={style} />;
}

/** A document state or a "Needs you" reason, whichever the row has. */
export function NeedPill({ state, style }: { state: DocState | NeedState; style?: CSSProperties }) {
  if (state in NEED_TONES) {
    const s = state as NeedState;
    return <Pill tone={NEED_TONES[s]} label={NEED_LABELS[s]} hint={NEED_HINTS[s]} style={style} />;
  }
  return <StatusPill state={state as DocState} style={style} />;
}
