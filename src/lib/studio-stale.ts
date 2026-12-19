// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// "Due for a refresh": what Home's "Needs you" calls out of date
// =============================================================================
// Pure functions, no Sanity and no React (studio-stale.test.ts). Three kinds of rule:
//   untouched  a page whose published copy has not changed in `days` and has no edit waiting
//   ended      a notice still switched on after its end date
//   quiet      a list with nothing new in `days` ("No new post since June")
// With no rules of its own a site gets defaultStaleRules(), worked out from its schema:
// every page type after six months, and every type with an on/off switch and an end date.
// =============================================================================

const DAY = 24 * 60 * 60 * 1000;

/** Six months: a page nobody has touched for this long is due a look. */
export const PAGE_STALE_DAYS = 183;

export type StaleRule =
  | { kind: 'untouched'; types: string[]; days?: number }
  | { kind: 'ended'; types: string[]; endField?: string; switchField?: string }
  | { kind: 'quiet'; type: string; dateField: string; days: number; name: string; one: string };

export interface StaleRow {
  id: string;
  type: string;
  name: string;
  /** Last changed, the end date, or the newest one's date, by the rule. */
  at: string;
}

export interface StaleItem {
  id: string;
  type: string;
  name: string;
  /** Why it is here, in plain words. */
  why: string;
  kind: StaleRule['kind'];
  /** How long ago it went stale, in days. */
  age: number;
}

/** The rules a schema asks for by itself. `pageTypes` are the types with an address. */
export function defaultStaleRules(
  types: { name: string; fields: string[] }[],
  pageTypes: string[],
): StaleRule[] {
  const rules: StaleRule[] = [];
  if (pageTypes.length) rules.push({ kind: 'untouched', types: pageTypes });
  const ended = types
    .filter((t) => t.fields.includes('enabled') && t.fields.includes('endDate'))
    .map((t) => t.name);
  if (ended.length) rules.push({ kind: 'ended', types: ended });
  return rules;
}

/** `June`, or `June 2025` when it was a year or more ago. */
export function monthLabel(iso: string, now: number, timeZone?: string): string {
  const d = new Date(iso);
  const year = (t: Date) => t.toLocaleString('en-US', { year: 'numeric', timeZone });
  const month = d.toLocaleString('en-US', { month: 'long', timeZone });
  const monthsAgo = Math.floor((now - d.getTime()) / (30 * DAY));
  return year(d) === year(new Date(now)) || monthsAgo < 11 ? month : `${month} ${year(d)}`;
}

/** `December 1`, with the year when it was not this year. */
export function dayLabel(iso: string, now: number, timeZone?: string): string {
  const d = new Date(iso);
  const year = (t: Date) => t.toLocaleString('en-US', { year: 'numeric', timeZone });
  const base = d.toLocaleString('en-US', { month: 'long', day: 'numeric', timeZone });
  return year(d) === year(new Date(now)) ? base : `${base}, ${year(d)}`;
}

/** A bare day reads as noon, so no time zone can shift it to the day before. */
const when = (date: string): number =>
  Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T12:00:00Z` : date);

/** One read for every rule, keyed r0, r1... The moment is written in: no params to keep in step. */
export function staleQuery(rules: readonly StaleRule[], now: number): string | null {
  if (rules.length === 0) return null;
  const live = '!(_id in path("drafts.**")) && !(_id in path("versions.**"))';
  const name = 'coalesce(title, name, internalTitle, heading, "")';
  const parts = rules.map((r, i) => {
    if (r.kind === 'untouched') {
      const cut = new Date(now - (r.days ?? PAGE_STALE_DAYS) * DAY).toISOString();
      return `"r${i}": *[_type in ${JSON.stringify(r.types)} && ${live} && _updatedAt < "${cut}" && count(*[_id == "drafts." + ^._id]) == 0][0...50]{"id": _id, "type": _type, "at": _updatedAt, "name": ${name}}`;
    }
    if (r.kind === 'ended') {
      const end = r.endField ?? 'endDate';
      const on = r.switchField ?? 'enabled';
      return `"r${i}": *[_type in ${JSON.stringify(r.types)} && ${live} && ${on} != false && defined(${end}) && ${end} < "${new Date(now).toISOString()}"][0...20]{"id": _id, "type": _type, "at": ${end}, "name": ${name}}`;
    }
    return `"r${i}": *[_type == ${JSON.stringify(r.type)} && ${live} && defined(${r.dateField})] | order(${r.dateField} desc)[0...1]{"id": _id, "type": _type, "at": ${r.dateField}, "name": ${name}}`;
  });
  return `{${parts.join(', ')}}`;
}

/** Every row that is due: notices first (they are wrong right now), then the longest neglected. */
export function staleItems(
  rules: readonly StaleRule[],
  rows: Readonly<Record<string, StaleRow[] | null | undefined>>,
  now: number,
  typeTitle: (type: string) => string,
  timeZone?: string,
): StaleItem[] {
  const out: StaleItem[] = [];
  rules.forEach((r, i) => {
    for (const row of rows[`r${i}`] ?? []) {
      const t = when(row.at);
      if (Number.isNaN(t)) continue;
      const age = Math.floor((now - t) / DAY);
      const iso = new Date(t).toISOString();
      const base = { id: row.id, type: row.type, kind: r.kind, age: Math.max(0, age) };
      const name = row.name?.trim() || typeTitle(row.type);
      if (r.kind === 'untouched' && age >= (r.days ?? PAGE_STALE_DAYS))
        out.push({ ...base, name, why: `Not updated since ${monthLabel(iso, now, timeZone)}` });
      if (r.kind === 'ended' && t < now)
        out.push({ ...base, name, why: `Ended ${dayLabel(iso, now, timeZone)}, still showing` });
      if (r.kind === 'quiet' && age >= r.days)
        out.push({
          ...base,
          name: r.name,
          why: `No new ${r.one} since ${monthLabel(iso, now, timeZone)}`,
        });
    }
  });
  const rank = (i: StaleItem) => (i.kind === 'ended' ? 0 : 1);
  return out.sort((a, b) => rank(a) - rank(b) || b.age - a.age);
}
