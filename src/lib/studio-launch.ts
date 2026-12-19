// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Home's setup checklist: the few things only the site's owner can provide
// =============================================================================
// Pure functions, no Sanity and no React (studio-launch.test.ts). The steps are the
// SITE's, in src/sanity/studioInterface.config.ts (home.checklist.steps); with none
// the checklist never shows. Home runs one GROQ read (launchQuery) and draws what
// launchItems() hands back.
//
// Derive, never store: a step whose answer is in the dataset carries a `check` and
// turns done by itself. What no document can say ("the photo releases are signed") is
// a `tick` step: the owner marks it done, kept in that browser only. The checklist
// goes away when every step is done.
// =============================================================================

import type { StudioTarget } from './studio-kit.ts';

export interface LaunchStep {
  id: string;
  /** The job, in plain words ("Add your first five events"). */
  title: string;
  /** One line on why it matters. */
  why: string;
  /**
   * A GROQ expression over published documents: a number (done at `need`, 1 by default)
   * or true/false. `count(*[_type == "event"])`.
   */
  check?: string;
  need?: number;
  /** Nothing in the dataset can answer it, so the owner ticks it. */
  tick?: boolean;
  /** Where "Do it" goes. */
  target?: StudioTarget;
  /** Instead of a screen: an email to the site's helper with this subject. */
  ask?: string;
}

export interface LaunchItem {
  id: string;
  title: string;
  why: string;
  /** Where things stand now ("2 of 5 so far"). */
  detail: string;
  done: boolean;
  target?: StudioTarget;
  ask?: string;
  /** Set when the owner ticks it. */
  tickId?: string;
}

export interface LaunchProgress {
  done: number;
  total: number;
  /** 0 to 100, whole numbers. */
  percent: number;
  complete: boolean;
}

/** One read for every step with a check; null when none has one. */
export function launchQuery(steps: readonly LaunchStep[]): string | null {
  const parts = steps.flatMap((s) => (s.check ? [`${JSON.stringify(s.id)}: ${s.check}`] : []));
  return parts.length ? `{${parts.join(', ')}}` : null;
}

/** The steps with where each one stands, in the order the site lists them. */
export function launchItems(
  steps: readonly LaunchStep[],
  answers: Readonly<Record<string, unknown>>,
  ticked: readonly string[] = [],
): LaunchItem[] {
  return steps.map((s) => {
    const answer = answers[s.id];
    const need = s.need ?? 1;
    const have = typeof answer === 'number' ? answer : answer === true ? need : 0;
    const checked = !s.check || have >= need;
    const marked = !s.tick || ticked.includes(s.id);
    const done = checked && marked;
    const detail = done
      ? s.check
        ? 'Done.'
        : 'You marked this done.'
      : !checked
        ? need > 1
          ? `${have} of ${need} so far.`
          : 'Not done yet.'
        : 'Mark it done when it is.';
    return {
      id: s.id,
      title: s.title,
      why: s.why,
      detail,
      done,
      target: s.target,
      ask: s.ask,
      // A step with a check too can only be ticked once the check passes.
      tickId: s.tick && checked ? s.id : undefined,
    };
  });
}

export function launchProgress(items: readonly LaunchItem[]): LaunchProgress {
  const total = items.length;
  const done = items.filter((i) => i.done).length;
  return {
    done,
    total,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
    complete: total > 0 && done === total,
  };
}

/** The ticked ids from the stored JSON, keeping only steps that still exist. */
export function parseTicked(raw: string | null, steps: readonly LaunchStep[]): string[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    const known = new Set(steps.filter((s) => s.tick).map((s) => s.id));
    return Array.isArray(v)
      ? v.filter((x): x is string => typeof x === 'string' && known.has(x))
      : [];
  } catch {
    return [];
  }
}
