// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// section-picker - the pure parts of the "Add a section" dialog
// =============================================================================
// The dialog is src/sanity/interface/sectionPicker/; everything here is plain
// data and functions, so node --test can hold it (section-picker.test.ts):
//
//   SECTION_CATALOG    a plain name, a one-line "use it for" and search words
//                      for every section a page can hold
//   describeSection    the catalog entry, or one made from the schema title
//   searchSections     plain-words search with synonyms ("directions" finds the map)
//   suggestSections    what fits THIS page: its slug and type, and what it lacks
//   insertTarget       where a new section goes, as Sanity's insert event wants it
//   slotLabel          the same place in words ("between Welcome and Contact")
//   sectionHeadline    a section's own heading, for the card rows
//   markerName         the name of a row with no heading of its own
//
// Nothing here imports the Studio, so the site build never pulls it in.
// =============================================================================

import { ui } from './studio-interface.ts';

export interface SectionInfo {
  /** The plain name on the card: "Opening hours". */
  name: string;
  /** One short line: what it is for. */
  useFor: string;
  /** Extra words people might search with. */
  words?: string[];
}

/**
 * Plain words for the family's shared sections. A site's own words win
 * (`sections.words` in studioInterface.config.ts), and a type in neither still
 * works: describeSection() makes a name from its schema title.
 */
export const SECTION_CATALOG: Record<string, SectionInfo> = {
  heroSection: {
    name: 'Opening banner',
    useFor: 'The big opener at the top of a page: a heading, a line and a photo.',
    words: ['hero', 'header', 'top', 'title', 'welcome', 'banner'],
  },
  richTextSection: {
    name: 'Text',
    useFor: 'A few paragraphs of words, with headings and links.',
    words: ['paragraph', 'words', 'article', 'writing', 'body'],
  },
  imageTextSection: {
    name: 'Photo beside words',
    useFor: 'A picture on one side and a few sentences on the other.',
    words: ['image', 'picture', 'side', 'feature'],
  },
  spacerSection: {
    name: 'Space or divider',
    useFor: 'A little breathing room or a line between two sections.',
    words: ['gap', 'line', 'break', 'separator', 'rule'],
  },
  columnsSection: {
    name: 'Text in columns',
    useFor: 'Two to five short columns of words side by side.',
    words: ['columns', 'side', 'three'],
  },
  buttonRowSection: {
    name: 'Row of buttons',
    useFor: 'Two to six links side by side, as buttons or small cards.',
    words: ['links', 'buttons', 'cards', 'navigation'],
  },
  photoSection: {
    name: 'One wide photo',
    useFor: 'A single photo across the page, with a caption.',
    words: ['image', 'picture', 'caption'],
  },
  photoCardsSection: {
    name: 'Cards with photos',
    useFor: 'Two to six cards, each a photo, a title and a few words.',
    words: ['cards', 'pictures', 'images', 'grid'],
  },
  iconCardsSection: {
    name: 'Cards with icons',
    useFor: 'Three or four short points, each with a small icon.',
    words: ['cards', 'icons', 'features', 'points', 'grid'],
  },
  letterSection: {
    name: 'A letter',
    useFor: 'A personal note, signed by the person who wrote it.',
    words: ['welcome', 'note', 'signature', 'message', 'owner'],
  },
  stepsRailSection: {
    name: 'Steps on a path',
    useFor: 'Numbered steps, one after another, down the page.',
    words: ['steps', 'how', 'process', 'numbers', 'path'],
  },
  hubSection: {
    name: 'Groups of cards',
    useFor: 'Cards sorted into groups, with a short index to jump around.',
    words: ['groups', 'index', 'directory', 'cards', 'links'],
  },
  hoursSection: {
    name: 'Opening hours',
    useFor: 'When you are open, filled in from Business info.',
    words: ['times', 'schedule', 'open', 'closed', 'when'],
  },
  mapSection: {
    name: 'Map and directions',
    useFor: 'Your address on a map, with a button for directions.',
    words: ['map', 'directions', 'address', 'location', 'where', 'find'],
  },
  contactCardSection: {
    name: 'Contact details',
    useFor: 'Phone, email and address, side by side.',
    words: ['phone', 'email', 'address', 'contact', 'call', 'reach'],
  },
  contactFormSection: {
    name: 'Contact form',
    useFor: 'A form people fill in to write to you.',
    words: ['form', 'message', 'email', 'write', 'enquiry'],
  },
  quoteSection: {
    name: 'One quote',
    useFor: 'A single quote, large, with who said it.',
    words: ['quote', 'testimonial', 'words', 'review'],
  },
  testimonialsSection: {
    name: 'Testimonials',
    useFor: 'What people have said about you, from your saved testimonials.',
    words: ['reviews', 'quotes', 'praise', 'clients'],
  },
  statSection: {
    name: 'Numbers row',
    useFor: 'Two to four numbers worth knowing, side by side.',
    words: ['stats', 'figures', 'facts', 'count'],
  },
  logoStripSection: {
    name: 'Row of logos',
    useFor: 'The logos of people you work with.',
    words: ['logos', 'partners', 'sponsors', 'press'],
  },
  guaranteeSection: {
    name: 'Promise',
    useFor: 'A short promise people can hold you to.',
    words: ['guarantee', 'trust', 'promise'],
  },
  faqSection: {
    name: 'Questions and answers',
    useFor: 'Common questions, each opening to its answer.',
    words: ['faq', 'questions', 'answers', 'help'],
  },
  syncedSection: {
    name: 'Synced section',
    useFor: 'A saved section that stays the same on every page using it.',
    words: ['saved', 'shared', 'reuse'],
  },
  gallerySection: {
    name: 'Photo gallery',
    useFor: 'A grid of photos people can open up large.',
    words: ['photos', 'pictures', 'images', 'grid', 'album'],
  },
  videoSection: {
    name: 'Video',
    useFor: 'One video from YouTube or Vimeo.',
    words: ['youtube', 'vimeo', 'watch', 'film'],
  },
  latestVideoSection: {
    name: 'Latest video',
    useFor: 'Your newest YouTube video, kept up to date by itself.',
    words: ['youtube', 'watch', 'newest', 'channel'],
  },
  embedSection: {
    name: 'Something from another site',
    useFor: 'A booking form, a calendar or another outside tool.',
    words: ['embed', 'code', 'booking', 'widget', 'iframe'],
  },
  rsvpSection: {
    name: 'RSVP',
    useFor: 'People say whether they are coming, and how many.',
    words: ['event', 'coming', 'attend', 'register', 'party'],
  },
  formSection: {
    name: 'Form',
    useFor: 'One of your saved forms, to sign up or ask for something.',
    words: ['form', 'register', 'sign', 'up', 'request'],
  },
  newsletterSection: {
    name: 'Newsletter sign-up',
    useFor: 'A box for an email address, to join your list.',
    words: ['email', 'subscribe', 'mailing', 'list'],
  },
  servicesGridSection: {
    name: 'Services',
    useFor: 'What you offer, as a grid, from your saved services.',
    words: ['services', 'offer', 'work', 'pricing'],
  },
  processSection: {
    name: 'How it works',
    useFor: 'Your steps from first call to finished job.',
    words: ['process', 'steps', 'how', 'works'],
  },
  storySection: {
    name: 'Your story',
    useFor: 'A longer piece about where you came from.',
    words: ['story', 'about', 'history', 'narrative'],
  },
  valuesSection: {
    name: 'What you believe in',
    useFor: 'The ideas behind the way you work.',
    words: ['values', 'philosophy', 'principles'],
  },
  founderSection: {
    name: 'About the founder',
    useFor: 'A photo and a few words about the person behind it.',
    words: ['founder', 'owner', 'bio', 'person'],
  },
  teamSection: {
    name: 'Team',
    useFor: 'The people, with photos and what they do.',
    words: ['people', 'staff', 'leaders', 'bios'],
  },
  serviceAreaSection: {
    name: 'Where you work',
    useFor: 'The places you cover.',
    words: ['area', 'towns', 'travel', 'places'],
  },
  dynamicListSection: {
    name: 'Automatic list',
    useFor: 'The newest posts or other items, kept up to date by itself.',
    words: ['latest', 'list', 'posts', 'news', 'automatic'],
  },
  ctaBandSection: {
    name: 'Closing invitation',
    useFor: 'A wide band that asks people to take the next step.',
    words: ['call', 'action', 'button', 'invitation', 'contact'],
  },
  journalPostsSection: {
    name: 'News posts',
    useFor: 'Your posts, newest first.',
    words: ['blog', 'news', 'journal', 'articles'],
  },
  documentsSection: {
    name: 'Files to download',
    useFor: 'PDFs and other files people can download.',
    words: ['files', 'pdf', 'download', 'documents', 'forms'],
  },
  privacyPolicySection: {
    name: 'Privacy policy',
    useFor: 'The words of your privacy policy.',
    words: ['privacy', 'legal', 'policy'],
  },
  accordionSection: {
    name: 'Fold-out answers',
    useFor: 'Headings that open to show more, to keep a page short.',
    words: ['faq', 'questions', 'answers', 'fold', 'details'],
  },
  tabsSection: {
    name: 'Tabs',
    useFor: 'A few short pages of words behind tabs.',
    words: ['tabs', 'switch', 'groups'],
  },
  countdownSection: {
    name: 'Countdown',
    useFor: 'Counts down to a day, then changes by itself.',
    words: ['timer', 'date', 'launch', 'event'],
  },
  noticeSection: {
    name: 'Notice',
    useFor: 'A closure or a change of plans that comes down by itself.',
    words: ['alert', 'announcement', 'closure', 'warning'],
  },
  timelineSection: {
    name: 'Timeline',
    useFor: 'Your story, year by year.',
    words: ['history', 'years', 'story', 'dates'],
  },
  eventDetailsSection: {
    name: 'Event details',
    useFor: 'The date, time and place, with a button for the calendar.',
    words: ['event', 'date', 'time', 'place', 'calendar'],
  },
  scheduleSection: {
    name: 'Schedule',
    useFor: 'Times, and what happens at each one.',
    words: ['times', 'program', 'agenda', 'when'],
  },
  calendarSubscribeSection: {
    name: 'Add our calendar',
    useFor: 'A button that adds your calendar to a phone.',
    words: ['calendar', 'subscribe', 'dates', 'events'],
  },
  progressSection: {
    name: 'Progress toward a goal',
    useFor: 'A bar that shows how far along you are.',
    words: ['goal', 'fund', 'raise', 'bar', 'campaign'],
  },
};

/**
 * Where the picture of each kind of section lives. `npm run thumbnails` shoots
 * them into public/section-thumbnails/, and the site serves them on the Studio's
 * own origin. A site that files them elsewhere says so (`sections.picture`). A
 * synced section shows whatever was saved, so it gets its icon instead.
 */
export function sectionThumbnailPath(type: string): string | undefined {
  if (type === 'syncedSection') return undefined;
  const own = ui().sections?.picture;
  return own ? own(type) : `/section-thumbnails/${type}.jpg`;
}

/** Schema titles, filled in as the Studio reads the section types, for words asked for by type alone. */
const schemaTitles = new Map<string, string>();
export function rememberSectionTitle(type: string, title: string | undefined): void {
  if (title) schemaTitles.set(type, title);
}

/** "Opening banner (big page opener)" -> name and use-for, for a type not in the catalog. */
export function splitTitle(title: string): { name: string; useFor: string } {
  const m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(title.trim());
  if (!m) return { name: title.trim(), useFor: '' };
  const useFor = m[2].charAt(0).toUpperCase() + m[2].slice(1);
  return { name: m[1], useFor: /[.!?]$/.test(useFor) ? useFor : `${useFor}.` };
}

/** The card's words for one type: the site's own, the catalog's, or ones made from its schema title. */
export function describeSection(type: string, schemaTitle?: string): SectionInfo {
  const own = ui().sections?.words?.[type];
  const base = SECTION_CATALOG[type] ?? fromTitle(type, schemaTitle ?? schemaTitles.get(type));
  if (!own) return base;
  return {
    name: own.title ?? base.name,
    useFor: own.use ?? base.useFor,
    words: own.keywords ? own.keywords.split(/[\s,]+/).filter(Boolean) : base.words,
  };
}

function fromTitle(type: string, schemaTitle: string | undefined): SectionInfo {
  if (schemaTitle) return splitTitle(schemaTitle);
  const words = type.replace(/Section$/, '').replace(/([a-z0-9])([A-Z])/g, '$1 $2');
  return { name: words.charAt(0).toUpperCase() + words.slice(1).toLowerCase(), useFor: '' };
}

// -----------------------------------------------------------------------------
// Search in plain words
// -----------------------------------------------------------------------------

/**
 * Words people type, and what they mean here. Each key also finds its values,
 * so "directions" finds the map. Kept small and plain: the catalog's own
 * `words` do most of the work.
 */
export const SYNONYMS: Record<string, string[]> = {
  money: ['fund', 'goal', 'pricing'],
  price: ['pricing', 'services'],
  donation: ['fund', 'goal'],
  map: ['directions', 'address', 'location', 'where'],
  directions: ['map', 'address', 'where'],
  address: ['map', 'directions', 'contact'],
  where: ['map', 'directions', 'address'],
  find: ['map', 'directions'],
  times: ['opening hours', 'schedule', 'when', 'hours'],
  time: ['opening hours', 'schedule', 'when'],
  when: ['times', 'schedule', 'date'],
  hours: ['times', 'schedule'],
  picture: ['photo', 'image', 'gallery'],
  pic: ['photo', 'image'],
  photo: ['picture', 'image', 'gallery'],
  image: ['photo', 'picture'],
  video: ['watch', 'youtube'],
  youtube: ['video', 'watch'],
  question: ['faq', 'answers', 'questions'],
  faq: ['questions', 'answers'],
  signup: ['form', 'register', 'newsletter', 'rsvp'],
  register: ['form', 'rsvp', 'sign up'],
  email: ['newsletter', 'contact', 'form'],
  phone: ['contact', 'call'],
  call: ['contact', 'phone'],
  staff: ['people', 'team', 'leaders'],
  team: ['people', 'staff'],
  review: ['testimonials', 'quote'],
  event: ['events', 'calendar', 'dates'],
  calendar: ['events', 'dates', 'subscribe'],
  announcement: ['notice', 'alert'],
  news: ['posts', 'notes', 'blog'],
  blog: ['news', 'posts'],
  welcome: ['opening banner', 'letter', 'hero'],
  header: ['opening banner', 'hero'],
  button: ['buttons', 'links', 'invitation'],
  link: ['buttons', 'links'],
  file: ['download', 'pdf'],
};

export interface SearchEntry {
  type: string;
  name: string;
  useFor: string;
  words?: string[];
  /** The group's title ("Media"), searched too. */
  group?: string;
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’'"“”]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** "photos" -> "photo", "directions" stays findable from "direction". */
const stem = (w: string) =>
  w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w;

function termsFor(word: string): string[] {
  const out = new Set([word, stem(word)]);
  for (const key of [word, stem(word)]) {
    for (const syn of SYNONYMS[key] ?? []) out.add(normalize(syn));
  }
  return [...out];
}

/** How well one entry matches one typed word: 0 is no match. */
function scoreWord(entry: SearchEntry, word: string): number {
  const name = normalize(entry.name);
  const nameWords = name.split(' ').map(stem);
  const extra = (entry.words ?? []).map(normalize);
  const use = normalize(entry.useFor);
  const group = normalize(entry.group ?? '');
  let best = 0;
  termsFor(word).forEach((term, i) => {
    // The typed word itself counts more than one of its synonyms.
    const weight = i < 2 ? 1 : 0.6;
    const t = stem(term);
    let s = 0;
    if (name === term) s = 10;
    else if (nameWords.includes(t) || name.startsWith(term)) s = 8;
    else if (name.includes(term)) s = 6;
    else if (extra.some((w) => w === term || stem(w) === t)) s = 5;
    else if (extra.some((w) => w.includes(term))) s = 4;
    else if (use.split(' ').map(stem).includes(t)) s = 3;
    else if (group.includes(term)) s = 2;
    best = Math.max(best, s * weight);
  });
  return best;
}

/**
 * Plain-words search. Every typed word must match something (so "photo
 * gallery" narrows), and the results come best match first. An empty query
 * returns the entries as they were.
 */
export function searchSections<T extends SearchEntry>(query: string, entries: T[]): T[] {
  const words = normalize(query).split(' ').filter(Boolean);
  if (words.length === 0) return entries;
  const scored: { entry: T; score: number; order: number }[] = [];
  entries.forEach((entry, order) => {
    let total = 0;
    for (const word of words) {
      const s = scoreWord(entry, word);
      if (s === 0) return;
      total += s;
    }
    scored.push({ entry, score: total, order });
  });
  return scored.sort((a, b) => b.score - a.score || a.order - b.order).map((s) => s.entry);
}

// -----------------------------------------------------------------------------
// Suggested for this page
// -----------------------------------------------------------------------------

export interface PageContext {
  /** The document type: "page", "homePage", "contactPage". */
  docType?: string;
  /** The page's address: "find-us". */
  slug?: string;
  /** The page's name: "Find us". */
  title?: string;
  /** The types already on the page, in order. */
  present: string[];
  /** The types this list can hold. */
  allowed: string[];
}

export interface Suggestion {
  type: string;
  /** Why it is suggested, in a few words: "For a visit page". */
  why: string;
}

/** Sections a page only needs once. A page that has one is not offered another. */
const ONCE = new Set([
  'heroSection',
  'hoursSection',
  'mapSection',
  'contactFormSection',
  'privacyPolicySection',
  'journalPostsSection',
  'calendarSubscribeSection',
  'ctaBandSection',
]);

interface PageRule {
  /** Matched against the slug, the title and the document type. */
  match: RegExp;
  why: string;
  types: string[];
}

/** What a page of each kind usually holds, most useful first. */
export const PAGE_RULES: PageRule[] = [
  {
    match: /home/,
    why: 'For the home page',
    types: [
      'servicesGridSection',
      'photoCardsSection',
      'testimonialsSection',
      'hoursSection',
      'dynamicListSection',
      'ctaBandSection',
    ],
  },
  {
    match: /visit|location|find|hours|direction|travel/,
    why: 'For a visit page',
    types: [
      'hoursSection',
      'mapSection',
      'contactCardSection',
      'stepsRailSection',
      'accordionSection',
    ],
  },
  {
    match: /event|calendar|race|party|workshop|camp|season/,
    why: 'For an event page',
    types: [
      'eventDetailsSection',
      'scheduleSection',
      'countdownSection',
      'mapSection',
      'rsvpSection',
      'calendarSubscribeSection',
      'accordionSection',
    ],
  },
  {
    match: /about|history|story|team|staff|who|values/,
    why: 'For an about page',
    types: [
      'storySection',
      'founderSection',
      'teamSection',
      'valuesSection',
      'timelineSection',
      'quoteSection',
      'photoCardsSection',
    ],
  },
  {
    match: /service|offer|price|pricing|package|shop|work/,
    why: 'For a services page',
    types: [
      'servicesGridSection',
      'processSection',
      'guaranteeSection',
      'testimonialsSection',
      'faqSection',
      'serviceAreaSection',
    ],
  },
  {
    match: /portfolio|gallery|photo|project/,
    why: 'For a page of work',
    types: ['gallerySection', 'photoCardsSection', 'photoSection', 'testimonialsSection'],
  },
  {
    match: /contact|reach|book|quote|order/,
    why: 'For a contact page',
    types: [
      'contactFormSection',
      'contactCardSection',
      'formSection',
      'hoursSection',
      'mapSection',
    ],
  },
  {
    match: /faq|question|help|support/,
    why: 'For a help page',
    types: ['faqSection', 'accordionSection', 'documentsSection', 'contactCardSection'],
  },
  {
    match: /news|journal|notes|blog|update/,
    why: 'For a news page',
    types: ['journalPostsSection', 'newsletterSection', 'dynamicListSection'],
  },
  {
    match: /join|volunteer|register|sign ?up|member/,
    why: 'For a sign-up page',
    types: [
      'formSection',
      'rsvpSection',
      'stepsRailSection',
      'progressSection',
      'accordionSection',
    ],
  },
];

/**
 * Up to `limit` sections that fit this page: first what the site itself put first for this
 * page (`sections.suggested`, by web address or document type), then what its kind of page
 * usually holds, then an opening banner if it has none at the top and an
 * invitation band if it has no closing line. Only types this list can hold,
 * and never a second copy of a once-a-page section.
 */
export function suggestSections(page: PageContext, limit = 6): Suggestion[] {
  const allowed = new Set(page.allowed);
  const present = new Set(page.present);
  const out: Suggestion[] = [];
  const seen = new Set<string>();
  const add = (type: string, why: string) => {
    if (seen.has(type) || !allowed.has(type)) return;
    if (ONCE.has(type) && present.has(type)) return;
    seen.add(type);
    out.push({ type, why });
  };

  const own = ui().sections?.suggested ?? {};
  for (const key of [page.slug, page.docType]) {
    for (const t of (key && own[key]) || []) add(t, 'Often used on this page');
  }

  const haystack = normalize(
    [page.slug ?? '', page.title ?? '', (page.docType ?? '').replace(/Page$/, '')].join(' '),
  );
  for (const rule of PAGE_RULES) {
    if (rule.match.test(haystack)) for (const t of rule.types) add(t, rule.why);
  }
  if (page.present[0] !== 'heroSection' && !present.has('heroSection')) {
    add('heroSection', 'Every page opens with one');
  }
  if (!present.has('ctaBandSection')) add('ctaBandSection', 'A closing invitation');
  // A page with nothing yet: the plain building blocks.
  if (page.present.length === 0) {
    for (const t of ['richTextSection', 'imageTextSection', 'photoCardsSection']) {
      add(t, 'A good place to start');
    }
  }
  return out.slice(0, limit);
}

// -----------------------------------------------------------------------------
// Where a new section goes
// -----------------------------------------------------------------------------

export type ReferenceItem = { _key: string } | number;

export interface InsertTarget {
  position: 'before' | 'after';
  referenceItem: ReferenceItem;
}

/**
 * Slot 0 is the top of the list, slot N (the number of sections) the end; slot
 * i sits just above section i. The answer is what Sanity's own insert event
 * takes (ArrayOfObjectsInputProps.onInsert), keyed to a section rather than an
 * index, so it still lands in the right place if someone else edits the list
 * while the dialog is open. An empty list (or one whose sections have no
 * keys) appends, which is what Sanity's own "Add item" does.
 */
export function insertTarget(keys: (string | undefined)[], slot: number): InsertTarget {
  const n = keys.length;
  const at = Math.max(0, Math.min(Math.trunc(Number.isFinite(slot) ? slot : n), n));
  if (n === 0) return { position: 'after', referenceItem: -1 };
  if (at < n) {
    const key = keys[at];
    return { position: 'before', referenceItem: key ? { _key: key } : at };
  }
  const last = keys[n - 1];
  return { position: 'after', referenceItem: last ? { _key: last } : -1 };
}

/** The same place in words, for the dialog's header. `names` are the sections' names in order. */
export function slotLabel(names: string[], slot: number): string {
  const n = names.length;
  if (n === 0) return 'It will be the first section on this page.';
  const at = Math.max(0, Math.min(slot, n));
  if (at === 0) return `It goes at the top, above ${quote(names[0])}.`;
  if (at === n) return `It goes at the end, after ${quote(names[n - 1])}.`;
  return `It goes between ${quote(names[at - 1])} and ${quote(names[at])}.`;
}

const quote = (s: string) => `“${s.length > 40 ? `${s.slice(0, 38).trimEnd()}...` : s}”`;

// -----------------------------------------------------------------------------
// A section's own heading, for the card rows
// -----------------------------------------------------------------------------

const HEADING_KEYS = [
  'heading',
  'title',
  'headline',
  'eyebrow',
  'label',
  'quote',
  'caption',
  'text',
];

/** Plain text from a string or a Portable Text array. */
function plain(value: unknown): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    return value
      .map((block) => {
        if (
          block &&
          typeof block === 'object' &&
          Array.isArray((block as { children?: unknown }).children)
        ) {
          return ((block as { children: { text?: unknown }[] }).children ?? [])
            .map((c) => (typeof c?.text === 'string' ? c.text : ''))
            .join('');
        }
        return '';
      })
      .join(' ');
  }
  return '';
}

/**
 * The words a section opens with: its heading, else its title, eyebrow and
 * so on. Accent markers (`*word*`, `_word_`) are dropped. Empty when the
 * section has no words yet.
 */
export function sectionHeadline(value: unknown, max = 80): string {
  if (!value || typeof value !== 'object') return '';
  const rec = value as Record<string, unknown>;
  for (const key of HEADING_KEYS) {
    const text = plain(rec[key]).replace(/[*_~]/g, '').replace(/\s+/g, ' ').trim();
    if (text) return text.length > max ? `${text.slice(0, max - 3).trimEnd()}...` : text;
  }
  return '';
}

interface PreviewedType {
  fields?: { name: string }[];
  preview?: {
    select?: Record<string, string>;
    prepare?: (selection: Record<string, unknown>) => { title?: unknown } | undefined;
  };
}

/** The title a type's own `preview` gives a value, unless the type has a heading to fill in. */
function previewName(value: unknown, schemaType: unknown, max = 80): string {
  const type = schemaType as PreviewedType | null | undefined;
  if (!value || !type?.preview) return '';
  if (type.fields?.some((f) => ['heading', 'title', 'headline'].includes(f.name))) return '';
  const { select = {}, prepare } = type.preview;
  const at = (path: string) =>
    path
      .split('.')
      .reduce<unknown>((v, key) => (v as Record<string, unknown> | null | undefined)?.[key], value);
  const picked = Object.fromEntries(Object.entries(select).map(([k, path]) => [k, at(path)]));
  try {
    const title = prepare ? prepare(picked)?.title : picked.title;
    const text = typeof title === 'string' ? title.replace(/\s+/g, ' ').trim() : '';
    return text.length > max ? `${text.slice(0, max - 3).trimEnd()}...` : text;
  } catch {
    return ''; // A preview that follows a reference: there is nothing here to follow.
  }
}

interface MarkerField {
  name: string;
  type?: { options?: { list?: unknown } };
}

/**
 * What a row is called when it has no heading of its own. A marker for a section built into the
 * page ({ section: 'hero' }) stores only which one it is, so its name is that choice's title in
 * the schema. A section that keeps its words elsewhere (a message, a list of numbers) is called
 * what its schema preview calls it. Empty for a section whose heading is simply not filled in.
 */
export function markerName(value: unknown, schemaType: unknown): string {
  const chosen = (value as { section?: unknown } | null)?.section;
  if (typeof chosen !== 'string' || !chosen) return previewName(value, schemaType);
  const fields = (schemaType as { fields?: MarkerField[] } | null | undefined)?.fields ?? [];
  const list = fields.find((f) => f.name === 'section')?.type?.options?.list;
  if (!Array.isArray(list)) return '';
  const hit = list.find((o: unknown) => (o as { value?: unknown } | null)?.value === chosen);
  return typeof hit?.title === 'string' ? hit.title : '';
}

// -----------------------------------------------------------------------------
// Row position, move buttons, and a problem named by its field
// -----------------------------------------------------------------------------

export interface RowPosition {
  /** Zero-based place in the list right now, or -1 when the key is not in it. */
  index: number;
  /** How many sections the list holds right now. */
  count: number;
}

/**
 * Where a row is, read from the list's live keys rather than the index Sanity
 * last handed the row. After a remove or a drag a row can keep drawing with its
 * old index for a moment ("section 4 of 3"), so the card asks the current list.
 */
export function rowPosition(
  keys: ReadonlyArray<string | undefined>,
  key: string,
  fallbackIndex = 0,
): RowPosition {
  const index = keys.indexOf(key);
  return { index: index < 0 ? fallbackIndex : index, count: keys.length };
}

export interface MoveState {
  canMoveUp: boolean;
  canMoveDown: boolean;
}

/** The first row cannot go up and the last cannot go down. */
export function moveState(index: number, count: number): MoveState {
  return { canMoveUp: index > 0 && index < count, canMoveDown: index >= 0 && index < count - 1 };
}

/** What Sanity's array `onItemMove` takes, or null when the row cannot go that way. */
export function moveEvent(
  index: number,
  count: number,
  direction: 'up' | 'down',
): { fromIndex: number; toIndex: number } | null {
  const s = moveState(index, count);
  if (direction === 'up') return s.canMoveUp ? { fromIndex: index, toIndex: index - 1 } : null;
  return s.canMoveDown ? { fromIndex: index, toIndex: index + 1 } : null;
}

/** `goalAmount` or `goal_amount` as "Goal amount". */
export function humanizeFieldName(name: string): string {
  const words = name
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .trim()
    .toLowerCase();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : '';
}

/** The slice of a Sanity schema type that field-title lookup reads. */
export interface FieldTypeLike {
  title?: string;
  fields?: { name: string; type: FieldTypeLike }[];
  of?: FieldTypeLike[];
}

/**
 * The title of the field a validation path ends at, walking the section's
 * schema from the path inside the section (`['goalAmount']`, or
 * `['cards', { _key }, 'title']`). Falls back to the humanized last field name
 * when the schema walk runs out; empty when the path names no field at all
 * (a warning about the whole section).
 */
export function fieldTitleForPath(type: FieldTypeLike | undefined, path: unknown[]): string {
  let current = type;
  let title = '';
  let lastName = '';
  for (const seg of path) {
    if (typeof seg === 'string') {
      lastName = seg;
      const field = current?.fields?.find((f) => f.name === seg);
      current = field?.type;
      title = field?.type?.title ?? '';
    } else if (current?.of && current.of.length === 1) {
      current = current.of[0];
    } else if (current?.of) {
      current = undefined;
    }
  }
  if (!lastName) return '';
  return title || humanizeFieldName(lastName);
}

/**
 * A row's problem in words. Sanity's bare "Required" says nothing on a card
 * that holds nine fields, so it becomes "Goal amount is missing"; every other
 * message is already a sentence and passes through.
 */
export function problemMessage(message: string, fieldTitle: string): string {
  const bare = message.trim().replace(/\.$/, '');
  if (fieldTitle && /^required$/i.test(bare)) return `${fieldTitle} is missing`;
  return message;
}
