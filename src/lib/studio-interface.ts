// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// The Studio interface's settings: every choice a site can make, and the defaults
// =============================================================================
// PORTS.md card 241. A site's own choices live in ONE file it owns,
// src/sanity/studioInterface.config.ts; this file holds the shape of that file, the
// defaults behind it and the small store the interface reads. Every key is optional:
// an empty config gives a complete Studio, because the menu, the tables, the New menu
// and the overview are worked out from the site's own structure.ts and schema.
//
// Read settings with ui() INSIDE a component or a function, never at the top of a
// module: the site's config is set when sanity.config.ts runs, after imports.
//
// Full reference with examples: docs/agent/studio-interface.md.
// Tests: studio-interface.test.ts.
// =============================================================================

import type { ComponentType, ReactNode } from 'react';
import type { StudioTarget } from './studio-kit.ts';
import type { CollectionOverride } from './studio-collections.ts';
import type { InterfaceColors, MenuTreatment, ToneOverrides } from './studio-interface-palette.ts';
import type { LaunchStep } from './studio-launch.ts';
import type { ReadyRule } from './studio-ready.ts';
import type { EditorLayoutOverride } from './editor-layout.ts';
import type { StaleRule } from './studio-stale.ts';
import type { SectionPage } from './section-lists.ts';
import { setLargeArt, type LargeArtSet } from './studio-large-art.ts';

/** A button on Home (the kit's QuickAction fits as it is). */
export interface HomeAction {
  title: string;
  detail?: string;
  target: StudioTarget;
  icon?: ComponentType;
  /** The one solid button. Without any, the first is solid. */
  main?: boolean;
}

/**
 * The cards Home can show. The last ones are the kit's own cards, drawn as they are:
 * `week` this week's jobs, `newsletter`, `pages` the map of
 * every page, `rail` the site's own kit homeRail cards. `videos` (card 242) and `coming` (card 247)
 * are retired: a config may still name them, and nothing is drawn.
 */
export type HomeCardId =
  | 'website'
  | 'needs'
  | 'coming'
  | 'recent'
  | 'visitors'
  | 'checklist'
  | 'week'
  | 'newsletter'
  | 'pages'
  | 'videos'
  | 'rail';

/** A built-in card by name, or a component of the site's own. */
export type HomeCard = HomeCardId | ComponentType;

/**
 * How Home is laid out. Different layouts, not different colors:
 *   columns  a greeting band, then two or three columns of cards
 *   focus    one calm, narrow column: what needs you, then everything else
 *   board    the greeting beside the actions, then an even grid of cards
 *   split    a wide main column with a slim side column
 *   kit      the Studio kit's own Home (src/sanity/kit/HomeTool.tsx), as before
 */
export type HomeArrangement = 'columns' | 'focus' | 'board' | 'split' | 'kit';

/**
 * A menu row that is not a whole tool: a list ({ pane: 'journal;journalEntry' }), a document
 * ({ doc: 'siteSettings' }), one field of it ({ doc: 'homePage', field: 'gallery' }), a new
 * document ({ create: 'event' }) or a tool under another name.
 */
export interface MenuLink {
  title: string;
  to: StudioTarget;
  icon?: ComponentType;
  hint?: string;
}

export interface MenuGroup {
  /** The small heading. Empty: no heading. */
  title: string;
  /** Tool names and links, in order. What this person cannot open is skipped. */
  tools: (string | MenuLink)[];
  /** Its heading opens and closes it. This is how it starts; each person's choice is remembered. */
  fold?: 'open' | 'closed';
}

/** One row of the New menu: a document type, or anywhere else with a name. */
export type NewItemConfig =
  | { type: string; title?: string; icon?: ComponentType }
  | { title: string; to: StudioTarget; icon?: ComponentType };

/** One thing the bell can say, from a site's own source. */
export interface BellItem {
  id: string;
  title: string;
  /** ISO time; leave out when the fact has none (the bell remembers when it first saw it). */
  at?: string | null;
  /** The Studio tool a click opens. */
  tool: string;
  urgent?: boolean;
}
export interface BellSource {
  id: string;
  /** Only read for people who have this tool. */
  tool?: string;
  /** Resolve null when the read failed: the bell then keeps what it knew. */
  load: (client: unknown) => Promise<BellItem[] | null>;
}

export interface StudioInterfaceConfig {
  /** The whole interface. `false` puts Sanity's own frame back, with the kit untouched. */
  enabled?: boolean;

  /**
   * The document editor's part (tabs across the top, side cards, the section editor, the
   * focused view). Its own switch, because it leans on parts of Sanity that can change in an
   * update: turn it off and every field is still there in Sanity's plain editor.
   */
  editor?: {
    enabled?: boolean;
    /** The section editor and the picture picker for page sections. Follows `enabled`. */
    sections?: boolean;
    /** Where the fields of one document type go. Anything left out is worked out from the schema. */
    layouts?: Record<string, EditorLayoutOverride>;
    /** Types that keep Sanity's plain form. */
    plain?: string[];
    /** `false`: no "Take off the website" action. */
    takeOff?: boolean;
  };

  menu?: {
    /** `dark` (the brand's deep color), `light` (paper) or `accent` (the brand color itself). */
    treatment?: MenuTreatment;
    /** A faint picture behind the menu: a CSS background ("url(/studio/weave.svg)" or a gradient). */
    texture?: string;
    /** How the open screen is marked. */
    marker?: 'bar' | 'fill' | 'outline';
    /** The group headings. */
    headings?: 'caps' | 'plain' | 'none';
    density?: 'roomy' | 'compact';
    /** Pixels, 200 to 320. */
    width?: number;
    /** Starts as icons only, until someone opens it. */
    startCollapsed?: boolean;
    groups?: MenuGroup[];
    /** Pinned at the bottom. */
    foot?: string[];
    /** Tools the menu and the palette never list (they still open from a link). */
    hidden?: string[];
    icons?: Record<string, ComponentType>;
    /** `false`: words only while the menu is open. Folded, it always has icons. */
    showIcons?: boolean;
    hints?: Record<string, string>;
    /** Content's lists: `open` shows them while Content is open, `always`, or as their own `group`. */
    lists?: 'open' | 'always' | 'group';
    /** Which lists, in order, by desk id, with the site's own name for each. Default: all of them. */
    listItems?: { pane: string; title?: string }[];
    /** The words beside the mark: a small line, then the name. Default: the brand's name. */
    lead?: string;
    name?: string;
    /** The mark's address. Default /favicon.svg. */
    mark?: string;
    /** `round` sits it on a pale disc, `plain` draws it as it is. */
    markShape?: 'round' | 'square' | 'plain';
    /** The site's own lockup in place of the mark and the name. It may paint its own ground. */
    brand?: ComponentType;
    /** How many recently edited documents to list; 0 for none. */
    recent?: number;
    /** A card of the site's own at the bottom of the menu (opening hours, a next event). */
    card?: ComponentType;
  };

  /** Colors, per scheme. Each one is checked for contrast and nudged if it cannot be read. */
  colors?: {
    light?: Partial<InterfaceColors>;
    dark?: Partial<InterfaceColors>;
    /** The status tones (ok, warn, alert, info, quiet, draft), each { fg, bg, bd }. */
    tones?: ToneOverrides;
  };

  type?: {
    /** CSS font stacks. Default: brand.config.json `studio.fonts`. */
    display?: string;
    body?: string;
    /** The display face's weight for headings, 400 by default. */
    headingWeight?: number;
    /** Corner size in pixels for cards; buttons take two thirds of it. Default: the brand's radius. */
    corners?: number;
    /** Corner size of buttons, when it is not two thirds of `corners`. 999 makes them round. */
    buttonCorners?: number;
    /** Corner size of pictures of pages. Default: slight (6 or less), however round the buttons are. */
    pictureCorners?: number;
    /** 1.1 makes every field, list and menu row a tenth larger. */
    scale?: number;
  };

  home?: {
    arrangement?: HomeArrangement;
    /** The cards, in order, in as many columns as you list. Default: per arrangement. */
    cards?: HomeCard[][];
    /** `false` drops the small live picture of the website, keeping its status. */
    thumbnail?: boolean;
    /** Default: the kit's quickActions. */
    actions?: HomeAction[];
    /** A line under the greeting. */
    line?: string;
    /** A picture for the greeting band, drawn at its right edge on a wide screen. */
    art?: { src: string; width: number; height: number };
    greeting?: 'band' | 'plain' | 'filled';
    /** The setup checklist inside "Your website"; empty or missing hides it. */
    checklist?: { title?: string; intro?: string; done?: string; steps: LaunchStep[] };
    /** The site's own cards, shown after the built-in ones. */
    extra?: ComponentType[];
  };

  content?: {
    /** A folder's main list, by desk id ({ content: 'announcement' }). Default: its first table. */
    homes?: Record<string, string>;
    /** What the tables say and show, per document type. */
    collections?: Record<string, CollectionOverride>;
    /** Types that keep Sanity's plain list. */
    plainLists?: string[];
    /** What the New menu makes, in order. Default: the types with a table that are added to often. */
    newItems?: NewItemConfig[];
    /** Types kept out of the overview, counts, search, New, Recently edited and Needs you. */
    hiddenTypes?: string[];
    /** Where a type keeps its name, in GROQ, when it is not a usual field: { photo: 'image.alt' }. */
    names?: Record<string, string>;
    /** The overview's cards, by document type. Default: the menu's lists. */
    overview?: string[];
    /** A line icon per document type or desk id. */
    icons?: Record<string, ComponentType>;
  };

  /** "Ready to publish" rules per document type. Default: worked out from the schema. */
  ready?: {
    rules?: Record<string, ReadyRule[]>;
    /** Types that show no panel. */
    skip?: string[];
    /** Leftover words of this site's own to catch, beside [Placeholder: ...] and the like. */
    placeholder?: RegExp;
  };

  /** What "Needs you" calls out of date. Default: pages untouched for a year, ended notices. */
  stale?: StaleRule[];

  /** Words for the "Add a section" window, by section type. Default: the schema's own. */
  sections?: {
    words?: Record<string, { title?: string; use?: string; keywords?: string }>;
    /** Section types suggested first, by page id or document type. */
    suggested?: Record<string, string[]>;
    /** The only section types a page may be offered. Leave out, or return undefined, for all. */
    allow?: (page: SectionPage) => string[] | undefined;
    /** Fields that are a page's list of sections, when their blocks are not named `...Section`. */
    lists?: string[];
    /** Which tab of the section editor a field sits in, by `field` or `type.field`. */
    tabs?: Record<string, 'words' | 'pictures' | 'look' | 'more'>;
    /** The picture of a section type. Default: /section-thumbnails/<type>.jpg (npm run thumbnails). */
    picture?: (type: string) => string | undefined;
    /** Small drawings for the choices of one field: { 'mySection.layout': { wide: () => <svg/> } }. */
    drawings?: Record<string, Record<string, () => ReactNode>>;
  };

  /** Types with Archive and Restore (an `archived` field). Default: `page`. */
  pageTypes?: string[];

  /**
   * Small pictures of the website's pages (the Pages table, the command palette's preview, the
   * card after Publish). Default on. Each is the real page in a small same-origin frame, so the
   * site must let its own pages be framed: `Content-Security-Policy: frame-ancestors 'self'` in
   * public/_headers (the starter has it), and no `X-Frame-Options: DENY`. A site that cannot
   * send that sets `pictures: false`: the pictures go, everything beside them stays.
   */
  pictures?: boolean;

  /** The Live preview's page list: which fixed pages, in what order, under what names. */
  preview?: {
    pages?: { type: string; label: string }[];
    /**
     * "Add to menu" in that list: 'list' writes Site settings' menu (the default), 'switch'
     * turns on the page's own "Show in the top menu" (only if the Header reads it), false hides
     * it. src/lib/preview-menu.ts.
     */
    menu?: 'list' | 'switch' | false;
    /** How many items the menu holds. Default 6. */
    menuMax?: number;
  };

  bell?: { sources?: BellSource[]; hide?: boolean };

  /** Pictures for empty lists and calm moments, by meaning ("checkup", "event"). */
  emptyArt?: Record<string, ComponentType>;

  /**
   * The site's large drawings (card 249) for Home, empty lists, first steps and finished
   * moments: largeArtFrom('/studio-art/large'). Missing: every screen stays as it was.
   */
  largeArt?: LargeArtSet;

  /** The site's clock, for every date the Studio shows. Default: the browser's. */
  timeZone?: string;
}

// -----------------------------------------------------------------------------
// The store
// -----------------------------------------------------------------------------

let config: StudioInterfaceConfig = {};

/** Set once, by studioInterface() in sanity.config.ts (and by the tests). */
export function setInterface(next: StudioInterfaceConfig): void {
  config = next ?? {};
  setLargeArt(config.largeArt);
}
/** The site's settings. Read it inside a function, never while a module loads. */
export const ui = (): StudioInterfaceConfig => config;

/** The three corner sizes in pixels. Pictures stay slight, so round buttons never make pill-shaped pictures. */
export function cornerSizes(
  type: NonNullable<StudioInterfaceConfig['type']>,
  corners: number,
): { card: number; button: number; picture: number } {
  const button = Math.round((corners * 2) / 3);
  return {
    card: corners,
    button: type.buttonCorners ?? button,
    picture: type.pictureCorners ?? Math.min(6, button),
  };
}

/** Page pictures are on unless the site turned them off (`pictures: false`). */
export const picturesOn = (c: StudioInterfaceConfig = config): boolean => c.pictures !== false;
export const interfaceOn = (c: StudioInterfaceConfig = config): boolean => c.enabled !== false;
export const editorOn = (c: StudioInterfaceConfig = config): boolean =>
  interfaceOn(c) && c.editor?.enabled !== false;
export const sectionEditorOn = (c: StudioInterfaceConfig = config): boolean =>
  editorOn(c) && c.editor?.sections !== false;

/** One config laid over another: objects join key by key, lists and values replace. */
export function mergeInterface(
  base: StudioInterfaceConfig,
  over: StudioInterfaceConfig,
): StudioInterfaceConfig {
  const plain = (v: unknown): v is Record<string, unknown> =>
    Boolean(v) && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype;
  const join = (a: unknown, b: unknown): unknown => {
    if (b === undefined) return a;
    if (!plain(a) || !plain(b)) return b;
    const out: Record<string, unknown> = { ...a };
    for (const [k, v] of Object.entries(b)) out[k] = join(a[k], v);
    return out;
  };
  return join(base, over) as StudioInterfaceConfig;
}

// -----------------------------------------------------------------------------
// The menu
// -----------------------------------------------------------------------------

/** Every tool the family ships has a place; one no group names goes under "More". */
export const DEFAULT_GROUPS: MenuGroup[] = [
  { title: '', tools: ['home'] },
  { title: 'Edit the website', tools: ['quick-update', 'structure', 'presentation', 'media'] },
  { title: 'Hear from people', tools: ['messages', 'rsvps'] },
  { title: 'Keep it running', tools: ['checkup', 'report', 'people'] },
];

export const DEFAULT_HINTS: Record<string, string> = {
  home: 'What needs doing, and what changed last',
  'quick-update': 'Make a small change in a minute',
  structure: 'Every page, post and list on the website',
  presentation: 'Edit while you look at the real page',
  media: 'Every photo and file you have uploaded',
  messages: 'What people sent through the website forms',
  rsvps: 'Who is coming to each event',
  checkup: 'Things on the website that need a look',
  report: 'How many people visited, and what they read',
  people: 'Who can sign in, and what each person can do',
  'site-guide': 'How to do things, step by step',
  vision: 'Ask the content questions in code (developers)',
};

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export interface ResolvedMenu {
  treatment: MenuTreatment;
  marker: 'bar' | 'fill' | 'outline';
  headings: 'caps' | 'plain' | 'none';
  density: 'roomy' | 'compact';
  width: number;
  startCollapsed: boolean;
  groups: MenuGroup[];
  foot: string[];
  hidden: string[];
  lists: 'open' | 'always' | 'group';
  recent: number;
  markShape: 'round' | 'square' | 'plain';
}

export function menuSettings(c: StudioInterfaceConfig = config): ResolvedMenu {
  const m = c.menu ?? {};
  return {
    treatment: m.treatment ?? 'dark',
    marker: m.marker ?? 'bar',
    headings: m.headings ?? 'caps',
    density: m.density ?? 'roomy',
    width: clamp(Math.round(m.width ?? 264), 200, 320),
    startCollapsed: m.startCollapsed ?? false,
    groups: m.groups ?? DEFAULT_GROUPS,
    foot: m.foot ?? ['site-guide'],
    // Sanity's own Schedules and Releases screens only say they are off.
    hidden: m.hidden ?? ['schedules', 'releases'],
    lists: m.lists ?? 'open',
    recent: clamp(m.recent ?? 4, 0, 8),
    markShape: m.markShape ?? 'round',
  };
}

/** The tool a target opens in: what decides whether this person sees the link. */
export const toolOf = (to: StudioTarget): string => ('tool' in to ? to.tool : 'structure');

/** The links a site put in its groups. */
export const menuLinks = (groups: MenuGroup[]): MenuLink[] =>
  groups.flatMap((g) => g.tools.filter((t): t is MenuLink => typeof t !== 'string'));

/** The rows in the menu's groups; a tool no group names goes under "More", so nothing is lost. */
export function groupTools<T extends { name: string }>(
  tools: T[],
  menu: Pick<ResolvedMenu, 'groups' | 'foot' | 'hidden'>,
): { title: string; tools: (T | MenuLink)[]; fold?: MenuGroup['fold'] }[] {
  const byName = new Map(tools.map((t) => [t.name, t]));
  const placed = new Set<string>(menu.foot);
  const groups: ReturnType<typeof groupTools<T>> = menu.groups.map((g) => ({
    title: g.title,
    ...(g.fold && g.title ? { fold: g.fold } : {}),
    tools: g.tools.flatMap((row): (T | MenuLink)[] => {
      if (typeof row !== 'string') return byName.has(toolOf(row.to)) ? [row] : [];
      const tool = byName.get(row);
      if (!tool || placed.has(row)) return [];
      placed.add(row);
      return [tool];
    }),
  }));
  // A tool the site linked under a name of its own has its row already.
  for (const { to } of menuLinks(menu.groups)) if ('tool' in to) placed.add(to.tool);
  const rest = tools.filter((t) => !placed.has(t.name) && !menu.hidden.includes(t.name));
  if (rest.length) groups.push({ title: 'More', tools: rest });
  return groups.filter((g) => g.tools.length > 0);
}

/** GROQ for the name a document goes by: the site's own field for its type, else the usual ones. */
export function nameQuery(names: Record<string, string> = {}): string {
  const usual = 'coalesce(title, name, heading, question, eventName, label, internalTitle)';
  const own = Object.entries(names).map(([t, groq]) => `_type == ${JSON.stringify(t)} => ${groq}`);
  return own.length ? `select(${own.join(', ')}, ${usual})` : usual;
}

// -----------------------------------------------------------------------------
// Home
// -----------------------------------------------------------------------------

const HOME_COLUMNS: Record<Exclude<HomeArrangement, 'kit'>, HomeCardId[][]> = {
  columns: [
    ['website', 'checklist', 'visitors', 'rail'],
    ['needs', 'week', 'newsletter'],
    ['recent', 'pages'],
  ],
  focus: [
    ['needs', 'week', 'website', 'checklist', 'recent', 'newsletter', 'visitors', 'rail', 'pages'],
  ],
  board: [
    ['website', 'needs', 'recent', 'visitors', 'checklist', 'week', 'newsletter', 'rail', 'pages'],
  ],
  split: [
    ['needs', 'recent', 'week', 'newsletter', 'pages'],
    ['website', 'checklist', 'visitors', 'rail'],
  ],
};

export interface ResolvedHome {
  arrangement: HomeArrangement;
  cards: HomeCard[][];
  greeting: 'band' | 'plain' | 'filled';
}

export function homeSettings(c: StudioInterfaceConfig = config): ResolvedHome {
  const h = c.home ?? {};
  const arrangement = h.arrangement ?? 'columns';
  return {
    arrangement,
    cards: h.cards ?? (arrangement === 'kit' ? [] : HOME_COLUMNS[arrangement]),
    greeting: h.greeting ?? (arrangement === 'focus' ? 'plain' : 'band'),
  };
}

/**
 * The name in the menu: a long one splits into a small line and a large one at the last
 * " of " or " for ", so "Friends of the River" keeps its size in a narrow menu.
 */
export function nameLines(
  brandName: string,
  menu: StudioInterfaceConfig['menu'] = config.menu,
): { lead: string; name: string; full: string } {
  if (menu?.name) return { lead: menu.lead ?? '', name: menu.name, full: brandName };
  if (menu?.lead) return { lead: menu.lead, name: brandName, full: brandName };
  const m = /^(.{6,} (?:of|for)) ((?:the )?\S+)$/i.exec(brandName);
  return brandName.length > 18 && m
    ? { lead: m[1], name: m[2], full: brandName }
    : { lead: '', name: brandName, full: brandName };
}

/** A type that is archived and restored instead of taken off the website. */
export const isPageType = (type: string): boolean => (config.pageTypes ?? ['page']).includes(type);
