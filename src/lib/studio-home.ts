// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care (the words are safe to edit)
// =============================================================================
// Home's dashboard cards, the pure half (Studio kit, PORTS.md card 115)
// =============================================================================
// Round four of the kit brings Home up to the WordPress staff dashboard on the
// family's WordPress sites: a dated greeting, a Fix-it list with names and Edit buttons, a "Your pages" map, and
// a "Watch how it is done" row. The React cards live in
// src/sanity/kit/HomeCards.tsx; everything they decide (ordering, plain words,
// which pages go in which group) is here, free
// of React and Sanity imports, so src/lib/studio-home.test.ts checks it in
// bare Node.
// =============================================================================

import type { CheckResult, Severity } from './studio-checkup.ts';
import type { StudioTarget } from './studio-kit.ts';

const isDraft = (id: string) => id.startsWith('drafts.');
const publishedId = (id: string) => (isDraft(id) ? id.slice('drafts.'.length) : id);

// -----------------------------------------------------------------------------
// The dated greeting
// -----------------------------------------------------------------------------

/** "Sunday, October 18", by the browser's clock and calendar. */
export function todayLine(now: Date): string {
  return now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

// -----------------------------------------------------------------------------
// The Fix-it list: the Checkup's findings, one row per page
// -----------------------------------------------------------------------------

export interface FixItRow {
  key: string;
  /** The page or thing's name ("Plan your visit"). */
  name: string;
  /** What is wrong with it, short ("A picture needs a description"). */
  reason: string;
  severity: Severity;
  target?: StudioTarget;
  targetLabel: string;
}

/**
 * Flatten the Checkup's findings into rows by name, the urgent ones first
 * (runCheckup already sorts by severity). A finding with `items` gives one row
 * per item; a finding without (a site's own rule) gives one row from its
 * label. "For information" never makes the list. Rows past `max` are left for
 * the Checkup itself; `more` says how many.
 */
export function fixItList(
  results: CheckResult[],
  max = 6,
): { rows: FixItRow[]; total: number; more: number } {
  const all: FixItRow[] = [];
  for (const r of results) {
    if (r.severity === 'For information') continue;
    if (r.items?.length) {
      r.items.forEach((item, i) =>
        all.push({
          key: `${r.id}-${i}`,
          name: item.name,
          reason: r.itemLabel ?? r.label,
          severity: r.severity,
          target: item.target,
          targetLabel: 'Edit',
        }),
      );
    } else {
      all.push({
        key: r.id,
        name: r.label,
        reason: r.detail,
        severity: r.severity,
        target: r.target,
        targetLabel: r.targetLabel ?? 'Open',
      });
    }
  }
  const rows = all.slice(0, Math.max(0, max));
  return { rows, total: all.length, more: all.length - rows.length };
}

// -----------------------------------------------------------------------------
// "Your pages": every page the editor can change, grouped by the site's config
// -----------------------------------------------------------------------------

/** One link in a group: the shape kit.config.ts writes (icon optional). */
export interface PageMapLinkLike {
  title: string;
  target: StudioTarget;
}

export interface PageMapGroupLike<L extends PageMapLinkLike = PageMapLinkLike> {
  title: string;
  links?: L[];
  /**
   * Also list every document of this type by name (custom pages), after the
   * links, so a page the editor builds tomorrow shows without a config change.
   */
  listType?: string;
}

/** A document the map can list (published or draft). */
export interface MapDoc {
  _id: string;
  _type: string;
  name?: string | null;
}

/**
 * The groups with their `listType` documents filled in: one row per document
 * (a draft and its published copy are one page), skipping any the group (or
 * an earlier group) already links to by id, sorted by name. Groups that end up
 * empty are dropped. A listed page that has never been published says so.
 */
export function resolvePageMap<L extends PageMapLinkLike>(
  groups: PageMapGroupLike<L>[],
  docs: MapDoc[],
): Array<{ title: string; links: Array<L | (PageMapLinkLike & { draftOnly?: boolean })> }> {
  const linked = new Set<string>();
  for (const g of groups) {
    for (const l of g.links ?? []) if ('doc' in l.target) linked.add(l.target.doc);
  }
  const out: Array<{
    title: string;
    links: Array<L | (PageMapLinkLike & { draftOnly?: boolean })>;
  }> = [];
  for (const g of groups) {
    const links: Array<L | (PageMapLinkLike & { draftOnly?: boolean })> = [...(g.links ?? [])];
    if (g.listType) {
      const byId = new Map<string, { name: string; published: boolean }>();
      for (const d of docs) {
        if (d._type !== g.listType) continue;
        const id = publishedId(d._id);
        if (linked.has(id)) continue;
        const prev = byId.get(id);
        const name = d.name?.trim() || prev?.name || 'Untitled page';
        byId.set(id, { name, published: Boolean(prev?.published) || !isDraft(d._id) });
      }
      const extra = [...byId.entries()]
        .sort((a, b) => a[1].name.localeCompare(b[1].name))
        .map(([id, v]) => ({
          title: v.name,
          target: { doc: id, type: g.listType as string },
          ...(v.published ? {} : { draftOnly: true }),
        }));
      for (const e of extra) linked.add(e.target.doc);
      links.push(...extra);
    }
    if (links.length) out.push({ title: g.title, links });
  }
  return out;
}

/**
 * Home's promise about what is public. Quick update puts most of its jobs on the website at
 * once, so a site that has one says so instead of "nothing is public until you press Publish".
 */
export function publicLine(quick: { job?: { kind: string; draft?: boolean } }[] = []): string {
  const atOnce = quick.some(({ job }) => !job || !(job.draft || job.kind === 'link'));
  return atOnce
    ? 'What you edit is private until you press Publish. A quick update goes live straight away.'
    : 'Nothing is public until you press Publish.';
}
