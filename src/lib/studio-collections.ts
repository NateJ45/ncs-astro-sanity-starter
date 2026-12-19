// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Content lists as tables: what each list shows (pure rules, unit tested)
// =============================================================================
// Every plain document list in the site's desk opens as a table (title, date, one
// extra column, when it was last changed, a status pill) instead of Sanity's thin
// list (PORTS.md card 241). Which columns a list gets is WORKED OUT FROM THE SCHEMA
// by deriveCollection(): its title field, its date, its picture, the one field worth a
// column. A site overrides any part in src/sanity/studioInterface.config.ts
// (content.collections), and can add a second table over one type with a filter.
//
// The rest of the file turns the documents a query returned into rows, sorts them,
// counts the tabs and picks the words for an empty list. No Sanity imports.
// The React side: src/sanity/interface/collections/. Tests: studio-collections.test.ts.
// =============================================================================

import type { ComponentType, ReactNode } from 'react';
import { docStatus, type DocState } from './studio-status.ts';
import { timeAgo } from './studio-kit.ts';

export type SortKey = 'title' | 'date' | 'updated' | 'rank';
export type SortDir = 'asc' | 'desc';
export type TabKey = 'all' | 'live' | 'drafts' | 'scheduled' | 'coming' | 'past' | 'archived';

/** A tab of the site's own: rows whose document passes a GROQ test ('featured == true'). */
export interface CustomTab {
  key: string;
  label: string;
  filter: string;
}
/** What a site's own view of a list is handed: the rows on screen, and the link that opens one. */
export interface CollectionViewProps {
  rows: CollectionRow[];
  /**
   * Returns a span with `className` on it and the link inside: `<span class="yours"><a>children</a></span>`.
   * To make a whole tile clickable, put the covering layer on the LINK (`.yours a::after`). On the
   * span (`.yours::after`) it covers the link, and nothing opens with a mouse.
   */
  renderLink: (row: CollectionRow, children: ReactNode, className: string) => ReactNode;
}
const isOwnTab = (t: TabKey | CustomTab): t is CustomTab => typeof t !== 'string';

export interface CollectionDef {
  /** The document type this table shows. */
  type: string;
  /** The heading ("Posts"). */
  title: string;
  /** What the "+" button adds: "New post". */
  newLabel: string;
  /** Plural noun for the empty and search-miss words ("posts"). */
  noun: string;
  /** One of them ("post"). */
  one: string;
  /** A sentence under the heading and on the overview card. May be empty. */
  explain: string;
  /** The second half of the empty-list line: "No posts yet." + this. */
  emptyLead: string;
  /** Where a document lives on the site, for the muted line under the title. null = no page. */
  addressPrefix: string | null;
  /** Column headings; null hides the column. */
  dateLabel: string | null;
  extraLabel: string | null;
  /** Show a clock time with the date. */
  showTime: boolean;
  /** The date column is a span with an end. */
  dateIsRange: boolean;
  hasThumb: boolean;
  /** A small picture of the live page on each row. Default: on, unless the rows have their own photo. */
  pagePicture?: boolean;
  /** The documents happen at a time, so the tabs are Coming up and Past. */
  timed?: boolean;
  defaultSort: { key: SortKey; dir: SortDir };
  /** The tabs, in order (default All, Live, Drafts, Scheduled). */
  tabs?: (TabKey | CustomTab)[];
  /** The tab it opens on (default the first), and a sort each tab switches to. */
  defaultTab?: string;
  tabSort?: Partial<Record<string, { key: SortKey; dir: SortDir }>>;
  /** GROQ projection pieces; every one is evaluated per document. */
  groq: {
    title: string;
    date: string;
    dateEnd: string;
    extra: string;
    thumb: string;
    /** The site's own order (the drag order, or any number or word that sorts). */
    rank?: string;
  };
  /** Written by an import, not by people: no New, no ticks, no Publish or Trash from the list. */
  readOnly?: boolean;
  /** A second way to see the list, drawn by the site (a grid of photos). `first`: it opens on it. */
  view?: { label: string; component: ComponentType<CollectionViewProps>; first?: boolean };
  /** What "ended" means for the status pill (the field holding an end date). */
  endsAtField: string | null;
  /** An extra GROQ condition, for a table that shows part of a type. */
  filter?: string;
  /** Private pages: every id is under the privatePage. path (src/lib/private-pages.ts). */
  privateIds?: boolean;
}

/** What a site may say about one list; anything left out is worked out from the schema. */
export type CollectionOverride = Partial<Omit<CollectionDef, 'groq'>> & {
  groq?: Partial<CollectionDef['groq']>;
};

/** The parts of a schema type the rules below read. */
export interface SchemaField {
  name: string;
  type: string;
  title?: string;
  to?: { type: string }[] | { type: string };
  of?: { type?: string; to?: unknown }[];
  hidden?: unknown;
}
export interface SchemaLite {
  name: string;
  title?: string;
  type?: string;
  fields?: SchemaField[];
  preview?: { select?: Record<string, string> };
}

const NO = 'null';
const TITLE_FIELDS = [
  'title',
  'name',
  'heading',
  'question',
  'subject',
  'internalTitle',
  'label',
  'from',
  'address',
];
const DATE_FIELDS = ['start', 'startsAt', 'publishedAt', 'date', 'eventDate', 'startDate'];
const END_FIELDS = ['end', 'endsAt', 'endDate'];
const EXTRA_FIELDS = [
  'category',
  'categories',
  'categoryRef',
  'role',
  'location',
  'attribution',
  'series',
  'group',
  'to',
  'url',
  'sectionType',
  'status',
  'author',
];
const THUMB_FIELDS = [
  'coverImage',
  'image',
  'photo',
  'picture',
  'featuredImage',
  'thumbnail',
  'logo',
];

const VOWEL_Y = /[aeiou]y$/i;
/** "Category" -> "Categories", "Post" -> "Posts", "Series" -> "Series". Titles already plural stay. */
export function plural(word: string): string {
  if (/(s|news|media)$/i.test(word) && !/(ss|us)$/i.test(word)) return word;
  if (/y$/i.test(word) && !VOWEL_Y.test(word)) return word.slice(0, -1) + 'ies';
  if (/(x|ch|sh|ss|us)$/i.test(word)) return word + 'es';
  return word + 's';
}
const bare = (title: string) => title.replace(/\s*\([^)]*\)\s*$/, '').trim() || title;
/** Lower case, but words in capitals (FAQ, PDF) keep them. */
const lower = (s: string) =>
  s
    .split(' ')
    .map((w) => (w.length > 1 && w === w.toUpperCase() ? w : w.toLowerCase()))
    .join(' ');

const refs = (f: SchemaField) => f.type === 'reference';
const refArray = (f: SchemaField) =>
  f.type === 'array' && (f.of ?? []).some((o) => o.type === 'reference');
/** The GROQ that reads a field as one short string. */
function asText(f: SchemaField): string | null {
  if (refs(f)) return f.name + '->title';
  if (refArray(f)) return f.name + '[0]->title';
  if (f.type === 'string' || f.type === 'text' || f.type === 'url' || f.type === 'email')
    return f.name;
  return null;
}

/** A table for a document type, worked out from its schema. Every guess can be overridden. */
export function deriveCollection(
  schema: SchemaLite,
  o: CollectionOverride = {},
  addressPrefix: string | null = null,
): CollectionDef {
  const fields = schema.fields ?? [];
  const byName = new Map(fields.map((f) => [f.name, f]));
  const find = (names: string[], ok: (f: SchemaField) => boolean) => {
    for (const n of names) {
      const f = byName.get(n);
      if (f && ok(f)) return f;
    }
    return undefined;
  };
  const isDate = (f: SchemaField) => f.type === 'date' || f.type === 'datetime';

  const previewTitle = schema.preview?.select?.title;
  const titleField =
    (previewTitle && !previewTitle.includes('.') && byName.get(previewTitle)?.name) ||
    find(TITLE_FIELDS, (f) => f.type === 'string' || f.type === 'text')?.name ||
    'title';
  const other = find(
    TITLE_FIELDS.filter((n) => n !== titleField),
    (f) => f.type === 'string' || f.type === 'text',
  )?.name;
  const date = find(DATE_FIELDS, isDate);
  const end = find(END_FIELDS, isDate);
  const timed = o.timed ?? Boolean(date && ['start', 'startsAt', 'eventDate'].includes(date.name));
  const range = !timed && date?.name === 'startDate' && Boolean(end);
  const extra = find(EXTRA_FIELDS, (f) => f.name !== titleField && asText(f) !== null);
  // The site's own image type has another name ("accessibleImage"), so the name of the field decides.
  const thumb = find(
    THUMB_FIELDS,
    (f) => /image|photo|picture/i.test(f.type) || f.type === 'object',
  );
  const schedules = byName.has('publishAt');

  const title = o.title ?? plural(bare(schema.title ?? schema.name));
  const noun = o.noun ?? lower(title);
  const one = o.one ?? lower(bare(schema.title ?? schema.name));
  const dateName = date?.title && date.title.length <= 12 ? date.title : range ? 'Showing' : 'Date';
  const def: CollectionDef = {
    type: schema.name,
    title,
    noun,
    one,
    newLabel: 'New ' + one,
    explain: '',
    emptyLead: 'Add the first one and it shows up here.',
    addressPrefix,
    dateLabel: date ? dateName : null,
    extraLabel: extra ? bare(extra.title ?? extra.name) : null,
    showTime: date?.type === 'datetime' && timed,
    dateIsRange: range,
    hasThumb: Boolean(thumb),
    timed,
    defaultSort: timed
      ? { key: 'date', dir: 'asc' }
      : byName.has('orderRank')
        ? { key: 'rank', dir: 'asc' }
        : date && !range
          ? { key: 'date', dir: 'desc' }
          : schema.name === 'page'
            ? { key: 'updated', dir: 'desc' }
            : { key: 'title', dir: 'asc' },
    tabs: [
      ...(timed
        ? (['coming', 'past', 'drafts'] as const)
        : schedules
          ? (['all', 'live', 'drafts', 'scheduled'] as const)
          : (['all', 'live', 'drafts'] as const)),
      ...(byName.has('archived') ? (['archived'] as const) : []),
    ],
    ...(timed
      ? {
          defaultTab: 'coming' as const,
          tabSort: {
            coming: { key: 'date' as const, dir: 'asc' as const },
            past: { key: 'date' as const, dir: 'desc' as const },
          },
        }
      : {}),
    groq: {
      title: other ? 'coalesce(' + titleField + ', ' + other + ')' : titleField,
      date: date?.name ?? NO,
      dateEnd: end?.name ?? NO,
      extra: extra ? (asText(extra) as string) : NO,
      thumb: thumb ? thumb.name + '.asset->url' : NO,
      ...(byName.has('orderRank') ? { rank: 'orderRank' } : {}),
    },
    endsAtField: range && end ? end.name : null,
  };
  const { groq, ...rest } = o;
  const merged = { ...def, ...rest, groq: { ...def.groq, ...groq } };
  // A column a site names has to have something to read; a query with no heading still gets one.
  if (groq?.extra && rest.extraLabel === undefined && !def.extraLabel) merged.extraLabel = 'About';
  if (groq?.thumb && rest.hasThumb === undefined) merged.hasThumb = true;
  if (groq?.date && rest.dateLabel === undefined && !def.dateLabel) merged.dateLabel = 'Date';
  merged.pagePicture ??= !merged.hasThumb;
  return merged;
}

/** The one GROQ query for a collection. Run it in the raw perspective so drafts come back too. */
export function collectionQuery(def: CollectionDef): string {
  const marks = (def.tabs ?? []).filter(isOwnTab);
  const own = marks.length
    ? `,\n  "marks": {${marks.map((t) => `${JSON.stringify(t.key)}: ${t.filter}`).join(', ')}}`
    : '';
  const rank = def.groq.rank ? `,\n  "rank": ${def.groq.rank}` : '';
  const only = def.filter ? ` && (${def.filter})` : '';
  return `*[_type == $type && !(_id in path("versions.**"))${only}]{
  _id, _updatedAt, publishAt, archived, allDay, repeats, endsOn,
  "title": ${def.groq.title},
  "slug": slug.current,
  "date": ${def.groq.date},
  "dateEnd": ${def.groq.dateEnd},
  "extra": ${def.groq.extra},
  "thumb": ${def.groq.thumb}${rank}${own}
}`;
}

/** A small, cropped version of an image CDN address. */
export function thumbUrl(url: string | null | undefined, size = 96): string | null {
  if (!url) return null;
  if (!/^https?:/.test(url)) return url; // already a small inline image
  return `${url}?w=${size}&h=${size}&fit=crop&auto=format`;
}

// -----------------------------------------------------------------------------
// Rows
// -----------------------------------------------------------------------------

/** One document as the query returns it (a draft and its published copy are separate here). */
export interface RawDoc {
  _id: string;
  _updatedAt?: string | null;
  publishAt?: string | null;
  archived?: boolean | null;
  allDay?: boolean | null;
  /** Timed lists: how it repeats ("none", "weekly"...) and the last day of the run, "YYYY-MM-DD". */
  repeats?: string | null;
  endsOn?: string | null;
  title?: string | null;
  slug?: string | null;
  date?: string | null;
  dateEnd?: string | null;
  extra?: string | null;
  thumb?: string | null;
  rank?: string | number | null;
  /** The site's own tabs this document passes, by key. */
  marks?: Record<string, boolean | null> | null;
}

export interface CollectionRow {
  /** The published id: what the editor opens. */
  id: string;
  title: string;
  /** "/journal/spring/", or null. */
  address: string | null;
  thumb: string | null;
  state: DocState;
  /** Timed lists: still on (see eventStillOn). True for every other type. */
  upcoming: boolean;
  /** The key date as stored (ISO), for sorting; null when the document has none. */
  date: string | null;
  dateText: string;
  extra: string;
  updatedAt: string | null;
  updatedText: string;
  rank?: string | number | null;
  marks?: Record<string, boolean | null> | null;
}

const isDraftId = (id: string) => id.startsWith('drafts.');
const publishedId = (id: string) => (isDraftId(id) ? id.slice('drafts.'.length) : id);

/** The site's own clock (src/data/site.ts timeZone), so a date reads the same in every browser. */
let CLOCK: string | undefined;
export function setCollectionClock(timeZone: string | undefined): void {
  CLOCK = timeZone;
}

const parseDay = (s: string): Date | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12)) : null;
};

/** "Dec 14, 2026": a plain date has no clock, so it is read as that day wherever the browser is. */
export function dayText(iso: string | null | undefined, withTime = false): string {
  if (!iso) return '';
  const plain = parseDay(iso);
  if (plain) {
    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeZone: 'UTC',
    }).format(plain);
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const day = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: CLOCK }).format(d);
  if (!withTime) return day;
  const time = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: CLOCK,
  }).format(d);
  return `${day}, ${time}`;
}

/** A notice's window in words. */
export function rangeText(from?: string | null, to?: string | null): string {
  const a = dayText(from);
  const b = dayText(to);
  if (a && b) return `${a} to ${b}`;
  if (a) return `From ${a}`;
  if (b) return `Until ${b}`;
  return 'No dates set';
}

/**
 * Is an event still to come? It starts ahead, or ends ahead, or repeats with no last day (or a
 * last day still to come). Same rule the Events list used before the table (the old
 * EVENT_STILL_ON filter), now run on rows so the editor's own clock decides.
 */
export function eventStillOn(
  e: {
    date?: string | null;
    dateEnd?: string | null;
    repeats?: string | null;
    endsOn?: string | null;
  },
  now: number,
): boolean {
  const at = (v?: string | null) => (v ? Date.parse(v) : NaN);
  if (at(e.date) >= now) return true;
  if (at(e.dateEnd) >= now) return true;
  if (e.repeats && e.repeats !== 'none') {
    if (!e.endsOn) return true;
    return Date.parse(`${e.endsOn}T23:59:59Z`) >= now;
  }
  return false;
}

function pick(draft: RawDoc | undefined, pub: RawDoc | undefined): RawDoc {
  return (draft ?? pub) as RawDoc;
}

/**
 * One row per document. The draft's words win (that is what the editor sees); the published
 * copy only decides "Live" or "Changes". Documents with no title still get a row, named so.
 */
export function rowsFromDocs(
  docs: RawDoc[],
  def: CollectionDef,
  now: number = Date.now(),
): CollectionRow[] {
  const byId = new Map<string, { draft?: RawDoc; pub?: RawDoc }>();
  for (const d of docs) {
    const id = publishedId(d._id);
    const slot = byId.get(id) ?? {};
    if (isDraftId(d._id)) slot.draft = d;
    else slot.pub = d;
    byId.set(id, slot);
  }
  const rows: CollectionRow[] = [];
  for (const [id, { draft, pub }] of byId) {
    const d = pick(draft, pub);
    const endsAt = def.endsAtField ? (d.dateEnd ?? null) : null;
    const updated = [draft?._updatedAt, pub?._updatedAt].filter(Boolean).sort().pop() ?? null;
    const date = d.date ?? null;
    const dateText = def.dateIsRange
      ? rangeText(d.date, d.dateEnd)
      : date
        ? dayText(date, def.showTime && !d.allDay)
        : '';
    const title = d.title?.trim() || `Untitled ${def.one}`;
    rows.push({
      id,
      title,
      address: def.addressPrefix && d.slug ? `${def.addressPrefix}${d.slug}/` : null,
      thumb: def.hasThumb ? thumbUrl(d.thumb) : null,
      upcoming: def.timed ? eventStillOn(d, now) : true,
      state: docStatus({
        published: Boolean(pub),
        draft: Boolean(draft),
        publishAt: draft?.publishAt ?? null,
        endsAt,
        archivedPublished: pub?.archived === true,
        archivedDraft: draft?.archived === true,
        now,
      }),
      date,
      dateText,
      extra: d.extra?.trim() ?? '',
      updatedAt: updated,
      updatedText: updated ? timeAgo(updated, now) : '',
      ...(d.rank == null ? {} : { rank: d.rank }),
      ...(d.marks ? { marks: d.marks } : {}),
    });
  }
  return rows;
}

// -----------------------------------------------------------------------------
// Tabs, search, sorting
// -----------------------------------------------------------------------------

const TAB_LABELS: Record<TabKey, string> = {
  all: 'All',
  live: 'Live',
  drafts: 'Drafts',
  scheduled: 'Scheduled',
  coming: 'Coming up',
  past: 'Past',
  archived: 'Archived',
};

const DEFAULT_TABS: TabKey[] = ['all', 'live', 'drafts', 'scheduled'];

/** The tabs a collection shows, in order. */
export function tabsFor(def: Pick<CollectionDef, 'tabs'>): Array<{ key: string; label: string }> {
  return (def.tabs ?? DEFAULT_TABS).map((t) =>
    isOwnTab(t) ? { key: t.key, label: t.label } : { key: t, label: TAB_LABELS[t] },
  );
}

const inTab = (r: Pick<CollectionRow, 'state' | 'upcoming' | 'marks'>, tab: string): boolean => {
  if (!(tab in TAB_LABELS)) return r.marks?.[tab] === true;
  // Archived documents wait in their own tab, as Trash does.
  if (tab === 'all') return !r.state.startsWith('archived');
  if (tab === 'coming') return r.upcoming;
  if (tab === 'past') return !r.upcoming;
  if (tab === 'live') return r.state === 'live' || r.state === 'changes' || r.state === 'ended';
  if (tab === 'drafts') return r.state === 'draft';
  if (tab === 'archived') return r.state.startsWith('archived') || r.state === 'restorePending';
  return r.state === 'scheduled';
};

export function tabCounts(
  rows: CollectionRow[],
  def: Pick<CollectionDef, 'tabs'>,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const t of tabsFor(def)) out[t.key] = rows.filter((r) => inTab(r, t.key)).length;
  return out;
}

/** Rows in a tab whose title or web address contains every word typed. */
export function filterRows(rows: CollectionRow[], tab: string, query: string): CollectionRow[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter((r) => {
    if (!inTab(r, tab)) return false;
    const hay = `${r.title} ${r.address ?? ''}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

const blank = (v: unknown) => v == null || v === '';
const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

/** Sorted copy. Rows without a date or update time always go last, whichever way it sorts. */
export function sortRows(rows: CollectionRow[], key: SortKey, dir: SortDir): CollectionRow[] {
  const sign = dir === 'asc' ? 1 : -1;
  const value = (r: CollectionRow) =>
    key === 'title'
      ? r.title
      : key === 'date'
        ? r.date
        : key === 'rank'
          ? (r.rank ?? null)
          : r.updatedAt;
  return [...rows].sort((a, b) => {
    const x = value(a);
    const y = value(b);
    if (blank(x) && blank(y)) return collator.compare(a.title, b.title);
    if (x == null || blank(x)) return 1;
    if (y == null || blank(y)) return -1;
    const c = key === 'title' ? collator.compare(String(x), String(y)) : x < y ? -1 : x > y ? 1 : 0;
    return c === 0 ? collator.compare(a.title, b.title) : c * sign;
  });
}

/** What a first click on a heading does: words and dates start newest first, titles A to Z. */
export function nextSort(
  current: { key: SortKey; dir: SortDir },
  key: SortKey,
): { key: SortKey; dir: SortDir } {
  if (current.key === key) return { key, dir: current.dir === 'asc' ? 'desc' : 'asc' };
  return { key, dir: key === 'title' ? 'asc' : 'desc' };
}

/** The sort note a screen reader and the heading both use. */
export function sortWords(key: SortKey, dir: SortDir): string {
  if (key === 'rank') return 'in your own order';
  if (key === 'title') return dir === 'asc' ? 'A to Z' : 'Z to A';
  return dir === 'asc' ? 'oldest first' : 'newest first';
}

// -----------------------------------------------------------------------------
// Empty states
// -----------------------------------------------------------------------------

/** What an empty list says, and whether it offers the create button. */
export interface EmptyCopy {
  title: string;
  lead: string;
  /** Only a list with nothing at all offers "New post"; a filtered tab is just calm. */
  create: boolean;
}

/**
 * The words for a list with nothing to show. No rows at all: what the list is for, plus a create
 * button. An empty tab (Past, Drafts...) gets one calm line and no button. A search that matches
 * nothing is handled by the table itself (it has its own "Clear the search").
 */
export function emptyCopy(def: CollectionDef, tab: string | null): EmptyCopy {
  if (tab === null || tab === 'all') {
    return { title: `No ${def.noun} yet.`, lead: def.emptyLead, create: true };
  }
  const lines: Record<Exclude<TabKey, 'all'>, string> = {
    live: `Nothing is live yet. Published ${def.noun} show up here.`,
    drafts: `No drafts waiting. Everything you have started is published.`,
    scheduled: `Nothing is scheduled. Set a publish date on a draft and it waits here.`,
    coming: `Nothing coming up. New ${def.noun} you add show up here.`,
    past: `Nothing in the past yet.`,
    archived: `Nothing is archived. An archived page is off the website and waits here.`,
  };
  return {
    title: lines[tab as keyof typeof lines] ?? `No ${def.noun} here just now.`,
    lead: '',
    create: false,
  };
}
