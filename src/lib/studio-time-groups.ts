// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand (the words)
// =============================================================================
// Time groups for the Studio's lists
// =============================================================================
// The Inbox list and the bell's panel sort their rows under the same plain headings:
// Today, Last 7 days, Earlier this month, Older. Calendar days, not 24-hour blocks, in
// the time zone given (the Inbox uses the site's time; the bell the browser's own).
// Pure and unit tested (studio-time-groups.test.ts). Not PORTABLE.
// =============================================================================

export const TIME_GROUPS = ['today', 'week', 'month', 'older'] as const;
export type TimeGroup = (typeof TIME_GROUPS)[number];

export const TIME_GROUP_LABELS: Record<TimeGroup, string> = {
  today: 'Today',
  week: 'Last 7 days',
  month: 'Earlier this month',
  older: 'Older',
};

/** The calendar day of `t` in `timeZone` (the browser's own when left out), as days since 1970. */
function dayNumber(t: number, timeZone?: string): { day: number; month: string } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(t));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const y = get('year');
  const m = get('month');
  return { day: Math.floor(Date.UTC(y, m - 1, get('day')) / 86_400_000), month: `${y}-${m}` };
}

/**
 * Which heading `iso` sits under, seen from `now`. Something dated in the future (a clock
 * running fast) counts as today; a date that cannot be read counts as older.
 */
export function timeGroup(iso: string, now: number, timeZone?: string): TimeGroup {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return 'older';
  const a = dayNumber(t, timeZone);
  const b = dayNumber(now, timeZone);
  const back = b.day - a.day;
  if (back <= 0) return 'today';
  if (back < 7) return 'week';
  if (a.month === b.month) return 'month';
  return 'older';
}

export interface TimeSection<T> {
  group: TimeGroup;
  label: string;
  items: T[];
}

/**
 * The rows under their headings, in heading order, keeping each row's own order inside a
 * heading. Headings with nothing under them are left out.
 */
export function groupByTime<T>(
  items: readonly T[],
  at: (item: T) => string,
  now: number,
  timeZone?: string,
): TimeSection<T>[] {
  const buckets = new Map<TimeGroup, T[]>(TIME_GROUPS.map((g) => [g, []]));
  for (const item of items) buckets.get(timeGroup(at(item), now, timeZone))?.push(item);
  return TIME_GROUPS.filter((g) => (buckets.get(g) ?? []).length > 0).map((g) => ({
    group: g,
    label: TIME_GROUP_LABELS[g],
    items: buckets.get(g) ?? [],
  }));
}
