// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand (the words and the order of the tiers)
// =============================================================================
// Home's "Needs you" list: one list from five sources
// =============================================================================
// Most urgent first, newest first inside each tier, so it reads top to bottom:
//
//   0  "Needs doing" findings from the Checkup (something is broken or missing)
//   1  new form messages (a person is waiting on an answer)
//   2  changes saved but not published (scheduled drafts are left to Coming up)
//   3  "Worth a look" findings, then things due for a refresh (oldest first)
//   4  upcoming events with sign-ups (soonest first)
//
// Pure, no Sanity or React, unit tested in studio-needs.test.ts. The Home tool
// (src/sanity/interface/home/Home.tsx) reads each source and hands the rows in.
// =============================================================================

import type { DocState } from './studio-status';
import type { StudioTarget } from './studio-kit';
import { TRASH_TYPE } from './studio-trash.ts';

/** Saved sections are building blocks, not pages: their unpublished drafts fold into one row. */
export const SAVED_SECTION_TYPE = 'sectionPreset';

/** The desk pane the one folded row opens: Content > Pages > Saved sections. */
export const SAVED_SECTIONS_PANE = 'pages;sectionPreset';

/** The kinds of document Recent edits never lists: the Trash's own record is not an edit. */
export function isRecentWorthy(type: string): boolean {
  return type !== TRASH_TYPE;
}

/** "14 saved sections are still drafts". */
export function savedSectionsLine(n: number): string {
  return n === 1 ? '1 saved section is still a draft' : `${n} saved sections are still drafts`;
}

/** The pill a row wears: a document's state, or one of the list's own. */
export type NeedPillState = DocState | 'fix' | 'look' | 'new' | 'signups';

export type NeedKind = 'fix' | 'message' | 'draft' | 'look' | 'stale' | 'rsvp';

export interface NeedItem {
  key: string;
  kind: NeedKind;
  /** The thing's name ("Plan your visit", "Sam Rivers"). */
  title: string;
  /** One short line on what is wanted ("A picture needs a description"). */
  detail: string;
  /** When it happened (ISO), for the newest-first order and the "2 hours ago" words. */
  at: string | null;
  pill: NeedPillState;
  target: StudioTarget;
  /** The verb on the row's button. */
  action: string;
}

export interface NeedDraft {
  id: string;
  type: string;
  typeTitle: string;
  name: string;
  updatedAt: string;
  published: boolean;
  publishAt?: string | null;
}

export interface NeedFinding {
  key: string;
  name: string;
  reason: string;
  severity: string;
  target?: StudioTarget;
  targetLabel: string;
}

export interface NeedMessage {
  key: string;
  from: string;
  form: string;
  receivedAt: string;
}

export interface NeedRsvp {
  key: string;
  name: string;
  startsAt: string | null;
  going: number;
  waiting: number;
  docId: string | null;
  docType: string | null;
}

/** A page, notice or list due for a refresh (studio-stale.ts staleItems). */
export interface NeedStale {
  id: string;
  type: string;
  name: string;
  why: string;
  /** How long ago it went stale, in days (bigger is older). */
  age: number;
}

export interface NeedSources {
  findings?: NeedFinding[] | null;
  messages?: NeedMessage[] | null;
  drafts?: NeedDraft[] | null;
  rsvps?: NeedRsvp[] | null;
  stale?: NeedStale[] | null;
}

const TIER: Record<NeedKind, number> = {
  fix: 0,
  message: 1,
  draft: 2,
  look: 3,
  stale: 4,
  rsvp: 5,
};

const time = (iso: string | null) => {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(t) ? 0 : t;
};

/** Every source as rows, most urgent first, newest first inside a tier (sign-ups: soonest first). */
export function mergeNeeds(src: NeedSources, now: number): NeedItem[] {
  const out: NeedItem[] = [];

  for (const f of src.findings ?? []) {
    if (f.severity === 'For information') continue;
    const urgent = f.severity === 'Needs doing';
    out.push({
      key: `fix:${f.key}`,
      kind: urgent ? 'fix' : 'look',
      title: f.name,
      detail: f.reason,
      at: null,
      pill: urgent ? 'fix' : 'look',
      target: f.target ?? { tool: 'checkup' },
      action: f.target ? f.targetLabel || 'Fix' : 'Open',
    });
  }

  for (const m of src.messages ?? []) {
    out.push({
      key: `message:${m.key}`,
      kind: 'message',
      title: m.from || 'Someone',
      detail: `Sent the ${m.form || 'contact'} form`,
      at: m.receivedAt,
      pill: 'new',
      target: { tool: 'messages' },
      action: 'Read',
    });
  }

  const savedSections: NeedDraft[] = [];
  for (const d of src.drafts ?? []) {
    // A draft set to publish by itself is on its way; Coming up shows it.
    if (d.publishAt && time(d.publishAt) > now) continue;
    // Saved sections are not pages and are never "not on the website yet": one quiet row for all.
    if (d.type === SAVED_SECTION_TYPE) {
      savedSections.push(d);
      continue;
    }
    out.push({
      key: `draft:${d.id}`,
      kind: 'draft',
      title: d.name,
      detail: d.published
        ? `${d.typeTitle}: changes saved, not on the website yet`
        : `${d.typeTitle}: not on the website yet`,
      at: d.updatedAt,
      pill: d.published ? 'changes' : 'draft',
      target: { doc: d.id, type: d.type },
      action: 'Open',
    });
  }

  if (savedSections.length > 0) {
    const newest = savedSections.reduce((a, b) => (time(b.updatedAt) > time(a.updatedAt) ? b : a));
    out.push({
      key: 'draft:saved-sections',
      // The 'stale' tier: after everything that needs an answer, and not counted in "N things need you".
      kind: 'stale',
      title: savedSectionsLine(savedSections.length),
      detail: 'They stay in your library until you publish or delete them.',
      at: newest.updatedAt,
      pill: 'draft',
      target: { pane: SAVED_SECTIONS_PANE },
      action: 'Open',
    });
  }

  for (const st of src.stale ?? []) {
    out.push({
      key: `stale:${st.id}`,
      kind: 'stale',
      title: st.name,
      detail: st.why,
      // Older first: a bigger age is an earlier moment.
      at: new Date(now - st.age * 86_400_000).toISOString(),
      pill: 'look',
      target: { doc: st.id, type: st.type },
      action: 'Open',
    });
  }

  for (const r of src.rsvps ?? []) {
    if (!r.startsAt || time(r.startsAt) < now) continue;
    if (r.going + r.waiting === 0) continue;
    out.push({
      key: `rsvp:${r.key}`,
      kind: 'rsvp',
      title: r.name,
      detail: `${r.going} coming${r.waiting ? `, ${r.waiting} waiting` : ''}`,
      at: r.startsAt,
      pill: 'signups',
      target: r.docId ? { doc: r.docId, type: r.docType ?? r.docId } : { tool: 'rsvps' },
      action: 'See',
    });
  }

  return out
    .map((item, i) => ({ item, i }))
    .sort((a, b) => {
      const tier = TIER[a.item.kind] - TIER[b.item.kind];
      if (tier) return tier;
      // Sign-ups: the soonest event first. Stale: the oldest first. Everything else: newest first.
      const diff =
        a.item.kind === 'rsvp' || a.item.kind === 'stale'
          ? time(a.item.at) - time(b.item.at)
          : time(b.item.at) - time(a.item.at);
      return diff || a.i - b.i;
    })
    .map(({ item }) => item);
}

/** "3 things need you" for the card's heading line; null when there is nothing. */
export function needsSummary(items: readonly NeedItem[]): string | null {
  const n = items.filter((i) => i.kind !== 'rsvp' && i.kind !== 'stale').length;
  if (n === 0) return null;
  return n === 1 ? '1 thing needs you' : `${n} things need you`;
}

/** Whether anything in the list is urgent enough to give the card its color edge. */
export function needsAttention(items: readonly NeedItem[]): boolean {
  return items.some((i) => i.kind === 'fix' || i.kind === 'message');
}
