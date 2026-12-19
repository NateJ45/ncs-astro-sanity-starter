// Safe to edit by hand
// =============================================================================
// The Studio kit's settings for this site (PORTS.md card 106)
// =============================================================================
// The ONE site-specific file for the kit in src/sanity/kit/ (which is PORTABLE
// and names no site). Everything the editor reads in Home, the Checkup and the
// tour that is about THIS site lives here. NOT marked PORTABLE: every fork
// rewrites it. Detail: docs/agent/studio-kit.md.
//
// The starter's values are neutral defaults. A fork sets the site's name, the
// helper's name, its staff ids, its weekly jobs and any site rules.
//
// Repos are public: no email addresses or other private contacts here. The
// help address comes from PUBLIC_STUDIO_HELP_EMAIL at build time (unset means
// the Ask card shows its words without an email button).
// =============================================================================

import type { KitConfig } from './kit/types';
import { genericRules, unconfirmedRule } from '../lib/studio-checkup';
import { RESERVED_SLUGS } from '../lib/reservedSlugs';
import { site } from '../data/site';
import { qualityRules } from '../lib/studio-checkup-quality';
import { addressRules } from '../lib/studio-checkup-addresses';
import { exampleTextRule, llmsRules } from '../lib/studio-prepublish';
import { TOURS, WELCOME, WHATS_NEW } from './studio-tours';
import {
  guides,
  GUIDE_CATEGORIES,
  GUIDE_FOR_FIELD,
  GUIDES_FOR_TYPE,
  GUIDES_TO_START,
} from './guides/content';
import { makeGuideView } from './components/GuideView';
import { envVal } from './urls';
import { boardConfig } from '../config/board';
import type { PageRules } from '../lib/page-guardrails';
import { AddDocumentIcon } from '@sanity/icons/AddDocument';
import { BellIcon } from '@sanity/icons/Bell';
import { EditIcon } from '@sanity/icons/Edit';
import { PinIcon } from '@sanity/icons/Pin';
import { HOURS_TIME_OPTIONS } from '../lib/business-hours';
import { runPageCheck } from './actions/checkPage';
import { PAGE_BUILDER_TYPES } from './pageBuilderConfig';
import { OWN_NEWSLETTER, OWN_NEWSLETTER_JOBS } from './ownNewsletter';
import { slugify } from '../lib/slugify'; // scaffold: journal

/**
 * Page types with a Google description (seoDescription). Not journalEntry: a
 * post's excerpt is its description when the SEO box is empty. Not
 * notFoundPage: search engines never list it.
 */
const SEO_TYPES = [
  'homePage',
  'aboutPage', // scaffold: about
  'servicesPage', // scaffold: services
  'processPage', // scaffold: process
  'faqPage', // scaffold: faq
  'contactPage',
  'journalPage', // scaffold: journal
  'privacyPage',
  'page',
];

export const kitConfig: KitConfig = {
  // The Report tool's parts and words (card 218).
  board: boardConfig,
  siteName: 'the website',

  helper: {
    name: 'your web designer',
    email: envVal('PUBLIC_STUDIO_HELP_EMAIL'),
  },

  // Sanity user ids of ADMINISTRATORS who should get the staff view too
  // (sanity.io/manage, Members). Ids, not emails: the repo is public. Everyone
  // who is not an administrator gets it anyway (card 175), and an administrator
  // can also be marked "Simple view" from the Studio, with no deploy.
  staff: [],

  // The Report is left off so only administrators see it; add 'report' here
  // when the client should have it (PORTS.md card 218).
  staffTools: ['home', 'structure', 'presentation', 'messages', 'rsvps', 'site-guide', 'checkup'],
  toolOrder: [
    'home',
    'report',
    'structure',
    'presentation',
    'messages',
    'rsvps',
    'site-guide',
    'checkup',
    'media',
  ],
  toolTitles: { structure: 'Content', presentation: 'Live preview' },

  // Desk item ids only a developer needs (ids from src/sanity/structure.ts,
  // for example 'start-here' or 'content'). None by default.
  staffHiddenPanes: [],

  // Everyday lists whose Delete becomes "Move to Trash". Pages keep their own
  // Archive (pageActions.tsx); singletons cannot be deleted at all.
  trashTypes: {
    announcement: 'Announcement',
    popup: 'Popup',
    testimonial: 'Testimonial', // scaffold: testimonials
    libraryDocument: 'Document', // scaffold: documents
    faqItem: 'Question and answer', // scaffold: faq
    faqCategory: 'Question group', // scaffold: faq
    journalEntry: 'Journal post', // scaffold: journal
    journalCategory: 'Journal category', // scaffold: journal
    service: 'Service', // scaffold: services
    philosophyPoint: 'Value', // scaffold: philosophy
    processStep: 'Process step', // scaffold: process
  },

  weekStartsOn: 1,
  // The site's recurring jobs, each ticked by a GROQ check (see the KitConfig
  // type in src/sanity/kit/types.ts). Empty hides Home's "This week" card.
  thisWeek: [],

  checkup: {
    rules: [
      ...genericRules({
        seoTypes: SEO_TYPES,
        altExemptFields: ['logo', 'favicon', 'icon', 'logoImage', 'seoImage'],
      }),
      // Flags text marked "to be confirmed" or "[confirm]" and unticked
      // `confirmed` boxes. Harmless when nothing carries them.
      unconfirmedRule(),
      // Links, headings, long Google text, pages nobody can reach, private
      // pages (PORTS.md card 122). fixedPaths are this site's built routes;
      // routes maps each slugged type to its address.
      ...qualityRules({
        seoTypes: SEO_TYPES,
        fixedPaths: [
          '/',
          '/about/', // scaffold: about
          '/services/', // scaffold: services
          '/process/', // scaffold: process
          '/faq/', // scaffold: faq
          '/journal/', // scaffold: journal
          '/contact/',
          '/privacy/',
        ],
        routes: {
          page: (slug) => `/${slug}/`,
          privatePage: (slug) => `/private/${slug}/`,
          journalEntry: (slug) => `/journal/${slug}/`, // scaffold: journal
        },
      }),
      // Card 245: redirects and short links the build had to leave out, and untidy addresses.
      ...addressRules({
        reserved: RESERVED_SLUGS,
        routes: {
          page: (slug) => `/${slug}`,
          privatePage: (slug) => `/private/${slug}`,
          journalEntry: (slug) => `/journal/${slug}`, // scaffold: journal
          newsletter: (slug) => `/newsletter/${slug}`,
        },
        timeZone: site.timeZone,
      }),
      // Card 123: words still starting "Example:" from a page template, and the
      // files for AI assistants (/llms.txt, /llms-full.txt) being stale.
      exampleTextRule(),
      ...llmsRules({ pageTypes: ['page'] }),
    ],
    ignoreTypes: ['sectionPreset', 'studioGuide', 'studioNotes', 'redirect'],
  },

  guide: {
    guides,
    categories: GUIDE_CATEGORIES,
    view: makeGuideView,
    // "Start here" on the guides home (card 242): a few pages to read first, in order.
    start: GUIDES_TO_START,
    // "Help for this page" (card 110): which guides each document type shows.
    forType: GUIDES_FOR_TYPE,
    // The quiet "How to" chip after a field's description (card 134): which
    // guide section explains which field, by name or schema type.
    forField: GUIDE_FOR_FIELD,
  },

  // Home's "Your pages" card (card 115): every page the editor can change, in
  // groups, each one click away. Links are StudioTargets (a document, a field
  // of one, a desk pane). `listType: 'page'` lists every custom page by name, so
  // a page built tomorrow shows up without touching this file. A fork regroups
  // these in its own words (a church: Main pages, Sermons and people, Settings).
  pages: [
    {
      title: 'Main pages',
      links: [
        { title: 'Home', target: { doc: 'homePage' } },
        { title: 'About', target: { doc: 'aboutPage' } }, // scaffold: about
        { title: 'Services', target: { doc: 'servicesPage' } }, // scaffold: services
        { title: 'Process', target: { doc: 'processPage' } }, // scaffold: process
        { title: 'Questions', target: { doc: 'faqPage' } }, // scaffold: faq
        { title: 'Journal (the list page)', target: { doc: 'journalPage' } }, // scaffold: journal
        { title: 'Contact', target: { doc: 'contactPage' } },
        { title: 'Privacy policy', target: { doc: 'privacyPage' } },
      ],
    },
    { title: 'Pages you built', listType: 'page' },
    // Password pages (card 122), listed by name like the pages above.
    { title: 'Private pages', listType: 'privatePage' },
    {
      title: 'Lists',
      links: [
        { title: 'Announcements', target: { pane: 'content;announcement' } },
        { title: 'Popups', target: { pane: 'content;popup' } },
        { title: 'Journal posts', target: { pane: 'journal;journalEntry' } }, // scaffold: journal
        { title: 'Questions and answers', target: { pane: 'content;faqItem' } }, // scaffold: faq
        { title: 'Testimonials', target: { pane: 'content;testimonial' } }, // scaffold: testimonials
        { title: 'Documents', target: { pane: 'content;libraryDocument' } }, // scaffold: documents
      ],
    },
    {
      title: 'Site-wide',
      links: [
        { title: 'Contact details and hours', target: { doc: 'businessInfo' } },
        { title: 'Menus', target: { doc: 'siteSettings', field: 'navItems' } },
        { title: 'Footer', target: { doc: 'siteSettings', field: 'footerColumns' } },
        { title: 'Site settings', target: { doc: 'siteSettings' } },
      ],
    },
  ],

  // Home's big buttons (card 110): this site's most common jobs, as intent
  // links. Keep it to four. A church might use "Add this week's sermon",
  // "Change service times", "Post an announcement", "Edit the homepage".
  quickActions: [
    {
      title: 'Edit the homepage',
      detail: 'Words, photos and sections.',
      target: { doc: 'homePage' },
      icon: EditIcon,
    },
    {
      title: 'Post an announcement',
      detail: 'The banner across the top of every page.',
      target: { create: 'announcement' },
      icon: BellIcon,
    },
    {
      title: 'Add a page',
      detail: 'A new page with its own address.',
      target: { create: 'page' },
      icon: AddDocumentIcon,
    },
    {
      title: 'Change contact details',
      detail: 'Phone, email, address and hours.',
      target: { doc: 'businessInfo' },
      icon: PinIcon,
    },
  ],

  // The page check inside "Help for this page" (card 110): the same three
  // checks as the "Check this page..." action, on the page-builder types.
  pageCheck: { types: [...PAGE_BUILDER_TYPES], run: (doc, client) => runPageCheck(client, doc) },

  // Card 137: the spotlight tours, the welcome and What's new live in
  // studio-tours.ts (plain data, unit-tested). tourSteps stays as the fallback
  // a site without `tours` still uses.
  tours: TOURS,
  welcome: WELCOME,
  whatsNew: WHATS_NEW,

  tourSteps: [
    {
      title: 'This is Home',
      short: 'Home',
      meaning: 'home',
      body: 'Home opens first every time. It shows whether your last change is on the website yet, and anything that needs you.',
    },
    {
      title: 'Content is where you edit',
      short: 'Content',
      meaning: 'content',
      body: 'Content in the side menu holds every page and list. Open one to change its words or pictures.',
    },
    {
      title: 'Live preview shows the real page',
      short: 'Preview',
      meaning: 'preview',
      body: 'Live preview shows the website as visitors will see it, with your unpublished changes in place. Turn on Edit mode and click any words to change them.',
    },
    {
      title: 'Nothing is public until you press Publish',
      short: 'Publish',
      meaning: 'publishing',
      body: 'Your changes are private until you press Publish, at the top right. After that the website updates itself in a few minutes.',
    },
    {
      title: 'Help is always one click away',
      short: 'Help',
      meaning: 'help',
      body: 'The Site Guide, at the foot of the side menu, has a short page for every job. Stuck? Home has a card for asking for help.',
    },
  ],

  // Quick update jobs as data (card 137): no build function, the kit does the
  // saving. A fork swaps these for its own weekly jobs. Shapes and the six job
  // kinds: docs/agent/studio-kit.md, "Quick update jobs".
  quickUpdate: [
    {
      id: 'banner-message',
      title: 'Put up a banner message',
      detail: 'A short line across the top of every page, until the day you pick.',
      meaning: 'notice',
      job: {
        kind: 'create',
        type: 'announcement',
        defaults: { internalTitle: 'Banner from Quick update', style: 'info', enabled: true },
      },
      fields: [
        { name: 'message', title: 'The message', kind: 'string', required: true, max: 160 },
        { name: 'endDate', title: 'Take it down after', kind: 'datetime' },
      ],
      doneMessage: 'The banner shows on every page once the website updates.',
    },
    {
      id: 'header-button',
      title: 'Show or hide the header button',
      meaning: 'settings',
      job: {
        kind: 'toggle',
        doc: 'siteSettings',
        field: 'headerCta.show',
        onLabel: 'The header button is showing',
        offLabel: 'The header button is hidden',
      },
    },
    {
      id: 'phone-number',
      title: 'Change the phone number',
      meaning: 'contact',
      job: { kind: 'edit', doc: 'siteSettings' },
      fields: [{ name: 'phone', title: 'Phone number', kind: 'string', max: 40 }],
    },
    // Card 196: a dated hours change (a holiday, a closure, a short day) on
    // Business info. The usual hours are never touched and the website goes
    // back to them by itself after the day (src/lib/business-hours.ts).
    {
      id: 'hours-change',
      title: 'Change the hours for a day',
      detail: 'Closed for a holiday, or different hours. Back to normal after.',
      meaning: 'times',
      job: {
        kind: 'append',
        doc: 'businessInfo',
        array: 'hoursChanges',
        itemType: 'hoursChange',
        at: 'end',
      },
      fields: [
        { name: 'date', title: 'Which day', kind: 'date', required: true },
        { name: 'endDate', title: 'Last day, if more than one', kind: 'date' },
        {
          name: 'kind',
          title: 'What is different',
          kind: 'select',
          required: true,
          options: [
            { title: 'Closed all day', value: 'closed' },
            { title: 'Different hours', value: 'hours' },
          ],
          initial: () => 'closed',
        },
        {
          name: 'opens',
          title: 'Opens (for different hours)',
          kind: 'select',
          options: HOURS_TIME_OPTIONS,
        },
        {
          name: 'closes',
          title: 'Closes (for different hours)',
          kind: 'select',
          options: HOURS_TIME_OPTIONS,
        },
        { name: 'note', title: 'Why (optional)', kind: 'string', max: 60 },
      ],
      doneMessage:
        'The website shows the change on that day and goes back to your usual hours by itself.',
    },
    // "Make a short link" (card 171) opens a new short link rather than a short
    // form: the full form has the page picker, the clash warnings while typing
    // and the QR code button, none of which a Quick update form can offer.
    {
      id: 'short-link',
      title: 'Make a short link',
      detail: 'A short address like /spring for a flyer, a card or a QR code.',
      meaning: 'link',
      job: { kind: 'link', target: { create: 'shortLink' } },
    },
  ],

  // "Post a photo" on Quick update (card 125): a photo from the phone into a
  // gallery on any page, or into a new journal post. Always a DRAFT; the editor
  // presses Publish. A fork names its own post type and words (a church: "A
  // new news post"), and can add a `note` for a site rule about photos.
  postPhoto: {
    galleryTypes: [...PAGE_BUILDER_TYPES],
    // scaffold: journal
    post: {
      label: 'A new journal post',
      type: 'journalEntry',
      build: ({ title, alt, caption, image, now }) => ({
        _type: 'journalEntry',
        title,
        slug: { _type: 'slug', current: slugify(title) },
        excerpt: (caption || alt).slice(0, 220),
        coverImage: image,
        publishedAt: now.toISOString(),
        body: [
          {
            _type: 'block',
            _key: 'photo-intro',
            style: 'normal',
            markDefs: [],
            children: [
              { _type: 'span', _key: 'photo-intro-text', text: caption || alt, marks: [] },
            ],
          },
        ],
      }),
    },
    // scaffold:end
  },

  liveSlowAfterMinutes: 15,

  // Home's banner (card 118): the navy welcome at the top of Home. A fork sets
  // its full-colour mark (or a reversed one in markOnDark), a decorative strip
  // for the foot (motif, a wide short SVG in public/), the greeting's accent and,
  // if the site has one, its display lettering for part of the name. Paths are
  // files in public/. Detail: docs/agent/studio-kit.md, "Home's banner".
  homeBanner: {
    mark: '/favicon.svg',
  },

  features: {
    home: true,
    guide: true,
    checkup: true,
    tour: true,
    trash: true,
    publishNote: true,
    // The Visitors card (card 115) asks /api/studio/visitors/, which says "not
    // set up yet" until the Worker has CF_ANALYTICS_TOKEN, CF_ACCOUNT_ID and
    // CF_WEB_ANALYTICS_SITE_TAG (OPERATIONS.md, "Visitor numbers").
    visitors: true,
    // The Report tool (card 218): on when the build has PUBLIC_BOARD_REPORT=true
    // (deploy.yml passes the repository variable). Its parts are src/config/board.ts.
    report: envVal('PUBLIC_BOARD_REPORT') === 'true',
    // The email backbone (card 127): the Newsletter card and RSVP counts. Each
    // says "not set up yet" until the Worker has the settings (OPERATIONS.md, "Email").
    mail: true,
    // Home's Newsletter card follows ownNewsletter.ts (card 187), the one switch for every
    // newsletter screen. TRUE (the default) keeps it.
    newsletter: OWN_NEWSLETTER,
    // Card 110: the status line under the top bar, and the help panel.
    navbarStatus: true,
    helpPanel: true,
    // Card 123: "Before you publish", the Checkup for the open document.
    publishPanel: true,
    // Card 176: the People tool, for administrators. Shows the sanity.io/manage
    // steps until the Worker has SANITY_MEMBERS_TOKEN (OPERATIONS.md, "People").
    people: true,
  },

  // The People tool (card 176, docs/agent/studio-people.md). plan: 'free' if the
  // project stays on Sanity's Free plan (no Editor role: helpers are invited as
  // Administrators and given the Simple view); 'auto' trusts the plan's roles.
  // Reword the roles here, e.g. roles: { helper: { title: 'Volunteer' } }.
  people: {
    plan: 'auto',
  },
};

// The website's own newsletter job and tile are left out while the list lives elsewhere
// (ownNewsletter.ts, card 187). Filtered here rather than in the list, so each job keeps its typing.
kitConfig.quickUpdate = kitConfig.quickUpdate?.filter(
  (job) => OWN_NEWSLETTER || !OWN_NEWSLETTER_JOBS.has(job.id),
);

/**
 * The site's own page-builder rules (the authoring kit, PORTS.md card 109).
 * Each one shows as a yellow WARNING beside a page's sections, never an error,
 * so nothing here can stop Publish or break content that is already live. The
 * built-in warnings (empty sections, leftover template example text, a synced
 * section with nothing picked) apply everywhere whatever this says. Logic and
 * tests: src/lib/page-guardrails.ts.
 *
 * The starter's defaults suit a custom page: open with a hero, one hero only,
 * and a nudge past twenty sections. A fork tunes these, or empties them.
 */
export const pageRules: PageRules = {
  // Document types the rules below apply to ('page' is a Custom page). The
  // built-in pages often open with something else on purpose, so they are off.
  appliesTo: ['page'],
  mustStartWith: ['heroSection'],
  atMostOnce: ['heroSection'],
  maxSections: 20,
};
