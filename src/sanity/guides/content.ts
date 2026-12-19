// =============================================================================
// Site Guide content: plain-language pages for the site's owner
// =============================================================================
// PORTS.md cards 41 and 242. This is DATA, not code: each guide is a page of typed
// blocks, drawn by the kit (src/sanity/kit/guide/). How to write one, with every
// block: docs/agent/studio-guides.md.
//
// WHY IT LIVES IN THE REPO. Guides held as Sanity documents can be deleted by
// the person who most needs them, do not travel with a fork, and are empty
// until somebody remembers to seed them. In the repo they cannot be lost and
// every fork inherits them with the code.
//
// ── THIS IS A TEMPLATE. REWRITE IT PER PROJECT. ─────────────────────────────
// What follows is the generic set: true of any site built on this starter. A real
// project rewrites the words for ITS jobs, in ITS language, named after the things
// in ITS Studio (race dates, sermons, events), and drops the pages it has no use for.
//
// Two things to keep when you rewrite:
//   1. The reassurance first. Nothing is public until you press Publish.
//   2. The wait. The first support question is always "I published and nothing happened".
//
// ── HOW TO WRITE ────────────────────────────────────────────────────────────
//   - One job per page. The answer first; the background in a fold-out.
//   - Say what to click, then what they will see.
//   - `backticks` for a THING YOU CLICK OR SEE, exactly as the Studio writes it.
//     src/lib/guide-wording.test.ts reads the Studio's own code and fails on a
//     name that is not there.
//   - **double asterisks** for a word worth emphasis, and for anything typed.
//   - [the words](guide:slug) or [the words](guide:slug#Heading) to link a guide.
//   - A fold with `fix: true` is also listed under "Something's wrong?", so title it
//     the way the person would say the problem.
//   - No em-dashes. `checked` is the day somebody last followed it in the Studio.
//   - `icon` is a NAME, never an emoji: one of GUIDE_ICON_MEANINGS in
//     src/lib/studio-look.ts ('clock'), or a meaning from the icon registry ('times').
//   - A picture: { kind: 'shot', key: 'publish-button' }, drawn from shots.ts.
// =============================================================================

import type { KitGuideBlock } from '../kit/guide/GuidePage';
import { phoneGuides } from './phoneGuides.ts';
import { peopleGuides } from './people.ts';
import { linkGuides } from './links.ts';
import { OWN_NEWSLETTER, OWN_NEWSLETTER_GUIDE } from '../ownNewsletter.ts';
import type { FieldGuideMap, StudioTarget } from '../../lib/studio-kit';

export type DiyLevel = 'self' | 'ask' | 'mixed';

/** Where a "Take me there" link goes: a page, a list, a tool, or something new. */
export type PathLink = StudioTarget;

/** Every block a guide can hold: the list in src/lib/guide-wiki.ts. */
export type GuideBlock = KitGuideBlock;

/** Names the prose refers to. Replace these, do not hardcode them in guides. */
export const SITE = {
  /** Who the owner should ask when a guide does not cover it. */
  contactName: 'your web designer',
};

/** The sections of the guide, in the order the contents list them. */
export const GUIDE_CATEGORIES = [
  'Start here',
  'Pages and words',
  'Sections',
  'Pictures',
  'Sharing and links',
  'Housekeeping',
] as const;
export type GuideCategory = (typeof GUIDE_CATEGORIES)[number];

export interface Guide {
  slug: string;
  category: GuideCategory;
  title: string;
  icon: string;
  lead: string;
  diy: DiyLevel;
  /** The day somebody last followed this page in the Studio, "2026-12-19". */
  checked?: string;
  /** A second level inside the section, for a section too long for one list. */
  group?: string;
  /** Slugs this guide used to have, or of guides joined into it: their links open this one. */
  was?: string[];
  /** How long the job takes: "About 5 minutes". */
  takes?: string;
  /** What it costs, when money could come into it: "Free". */
  cost?: string;
  /** Things to have ready before starting. */
  ready?: string[];
  body: GuideBlock[];
}

/** The day this whole set was last followed, step by step, in the Studio. */
const CHECKED = '2026-12-19';

export const guides: Guide[] = [
  // ── Start here ─────────────────────────────────────────────────────────────
  {
    slug: 'start-here',
    category: 'Start here',
    title: 'Start here: how this all works',
    icon: 'info',
    lead: 'Two minutes that make everything else make sense.',
    diy: 'self',
    checked: CHECKED,
    body: [
      {
        kind: 'p',
        text: 'This is the **Studio**: the private place where the website is edited. The **website** is what visitors see. You change things here, press `Publish`, and they show on the website a few minutes later.',
      },
      {
        kind: 'callout',
        tone: 'positive',
        title: 'You cannot break the website by looking around.',
        text: 'Nothing changes for visitors until you press `Publish`. What you type is saved by itself as a private draft, so you can stop halfway and come back tomorrow.',
      },
      { kind: 'h', text: 'How a change reaches the website' },
      {
        kind: 'steps',
        items: [
          'Open what you want to change. Pages and lists are under `Content` in the menu on the left.',
          'Change the words or pictures. A pill at the top says `Changes`: saved, but only you can see it.',
          'Press `Publish`, at the top right.',
          'A note says `Published. Updating the website...`, and a few minutes later `Live on the website`.',
        ],
      },
      { kind: 'h', text: 'What the pills mean' },
      {
        kind: 'table',
        head: ['The pill says', 'What it means'],
        rows: [
          ['`Live`', 'On the website, with nothing waiting.'],
          ['`Changes`', 'On the website, but your newest changes are not published yet.'],
          ['`Draft`', 'Never published. Visitors cannot see it.'],
          ['`Scheduled`', 'A draft that publishes itself at the time you set.'],
        ],
      },
      { kind: 'h', text: 'If something is not right' },
      {
        kind: 'fold',
        fix: true,
        title: 'I published, but the website has not changed',
        body: [
          {
            kind: 'steps',
            items: [
              'Look at the line at the top right. If it says `Updating the website, about 3 minutes`, the change is on its way.',
              'When it says `Website up to date`, open the page on the website and reload it.',
              'Still the old words? Open the page here. If its pill says `Changes`, it was not published: press `Publish`.',
            ],
          },
          {
            kind: 'p',
            text: `If the line says the update is taking longer than usual for more than an hour, ask ${SITE.contactName}. Your change is safe.`,
          },
        ],
      },
      {
        kind: 'fold',
        fix: true,
        title: 'I cannot press Publish',
        body: [
          {
            kind: 'p',
            text: 'If it says `Nothing new to publish`, there are no changes waiting. If it says `Not ready to publish yet`, a box still needs something: look down the page for a red note, fix that box, and the button works again.',
          },
        ],
      },
      {
        kind: 'fold',
        fix: true,
        title: 'I made a mess of a page',
        body: [
          {
            kind: 'p',
            text: 'If you have not published, visitors have seen nothing. Click the three dots beside the `Publish` button at the bottom right, then `Discard changes`, and the page goes back to what is on the website now. If you did publish it, see [Go back to an earlier version](guide:earlier-versions).',
          },
        ],
      },
      { kind: 'seealso', items: ['find-your-way', 'edit-a-page', 'before-you-publish'] },
    ],
  },
  {
    slug: 'find-your-way',
    category: 'Start here',
    title: 'Find your way around',
    icon: 'menu',
    lead: 'What is in the menu on the left and the bar along the top.',
    diy: 'self',
    checked: CHECKED,
    body: [
      {
        kind: 'p',
        text: 'The quickest way to anything is `Search or jump to…` at the top: type part of a name and press Enter. On a keyboard, **Ctrl K** opens it (Command K on a Mac).',
      },
      { kind: 'h', text: 'The menu on the left' },
      {
        kind: 'p',
        text: 'On a phone it is behind the `Menu` button at the top. You may not see every one of these: some are for administrators.',
      },
      {
        kind: 'table',
        head: ['Open this', 'To do this'],
        rows: [
          ['`Home`', 'See what needs you and what is coming up.'],
          ['`Quick update`', 'Make a small change in a minute, on a phone too.'],
          ['`Content`', 'Find every page and list on the website.'],
          ['`Live preview`', 'Edit while you look at the real page.'],
          ['`Media`', 'Look through every picture and file you have uploaded.'],
          ['`Messages`', 'Read what people sent through the website forms.'],
          ['`Checkup`', 'See what on the website needs a look.'],
          ['`Site Guide`', 'Come back here.'],
        ],
      },
      { kind: 'h', text: 'The bar along the top' },
      {
        kind: 'bullets',
        items: [
          '`New` makes something new: a page, an announcement and so on.',
          'The bell holds news: a message that came in, or your change going live.',
          'The round button with your initials holds `Appearance` (light or dark) and `Sign out`.',
          'Under the bar, a small line says whether the website has your latest changes. See [Is my change on the website yet?](guide:website-status)',
        ],
      },
      {
        kind: 'fold',
        title: 'Keyboard shortcuts',
        body: [
          {
            kind: 'p',
            text: 'Press **?** anywhere outside a text box to see them all, or click `Keyboard shortcuts` at the foot of the menu.',
          },
        ],
      },
      { kind: 'seealso', items: ['start-here', 'home-page', 'website-status'] },
    ],
  },
  {
    slug: 'home-page',
    category: 'Start here',
    title: 'What Home shows you',
    icon: 'home',
    lead: 'Home opens first every time. Here is what each card is for.',
    diy: 'self',
    checked: CHECKED,
    body: [
      { kind: 'path', items: ['Home'], link: { tool: 'home' } },
      {
        kind: 'p',
        text: 'Home changes nothing by itself. Every row and button on it takes you to the thing it names. The buttons across the top are the jobs people do most.',
      },
      {
        kind: 'table',
        head: ['Card', 'What it tells you'],
        rows: [
          [
            '`Your website`',
            'Whether the website has your latest changes, when it was last updated, and a button to open it.',
          ],
          [
            '`Needs you`',
            'Drafts you have not published, new messages, and things the Checkup found, most urgent first. The button on a row opens it at the right spot.',
          ],
          [
            '`Coming up`',
            'What will publish by itself, soonest first. See [Publish something later](guide:publish-later).',
          ],
          ['`Recent edits`', 'The last things anyone changed. Click one to open it again.'],
          [
            '`Visitors and Google`',
            'Visits this week, the most read pages and how people found the website.',
          ],
        ],
      },
      { kind: 'p', text: 'A card with nothing to say may not show at all. That is normal.' },
      {
        kind: 'fold',
        title: 'It says visitor numbers are not switched on yet',
        body: [
          {
            kind: 'p',
            text: `They need connecting once. Ask ${SITE.contactName}; after that the card fills in by itself.`,
          },
        ],
      },
      { kind: 'seealso', items: ['find-your-way', 'website-status', 'housekeeping'] },
    ],
  },
  {
    slug: 'website-status',
    category: 'Start here',
    title: 'Is my change on the website yet?',
    icon: 'clock',
    lead: 'The small line at the top right answers this, wherever you are in the Studio.',
    diy: 'self',
    checked: CHECKED,
    body: [
      {
        kind: 'table',
        head: ['It says', 'What it means'],
        rows: [
          ['`Website up to date`', 'Everything you have published is on the website.'],
          [
            '`Updating the website, about 3 minutes`',
            'You published something and the website is being rebuilt. You do not need to wait for it.',
          ],
          [
            '`The website update is taking longer than usual`',
            'It has been a while. Your change is safe. Click `Details` to see more.',
          ],
        ],
      },
      {
        kind: 'callout',
        tone: 'primary',
        title: 'Why it is not instant',
        text: 'The website is built ahead of time so that it opens fast for visitors. Each time you publish, it is built again, which takes a few minutes.',
      },
      {
        kind: 'fold',
        fix: true,
        title: 'The website update is taking longer than usual',
        body: [
          {
            kind: 'steps',
            items: [
              'Give it an hour. Another update may be finishing first.',
              'If there is a `Try again` button, press it once.',
              `Still stuck? Ask ${SITE.contactName}. Nothing you published is lost.`,
            ],
          },
        ],
      },
      {
        kind: 'fold',
        title: 'There is no line at all',
        body: [
          {
            kind: 'p',
            text: 'It shows once the website has said when it was last built. On a brand new website it can be missing for a while.',
          },
        ],
      },
      { kind: 'seealso', items: ['start-here', 'home-page'] },
    ],
  },
  {
    slug: 'help-panel',
    category: 'Start here',
    title: 'Get help while you edit',
    icon: 'bulb',
    lead: 'The right guide, open beside the page you are working on.',
    diy: 'self',
    checked: CHECKED,
    body: [
      {
        kind: 'steps',
        items: [
          'Open anything for editing.',
          'In the row of small icons at its top right, click the question mark, `Help for this page`.',
          'A panel opens beside your boxes. `Worth a look` lists things on this page to check. `How to` holds the guides for this kind of page.',
          'Close it with the cross. It never changes anything.',
        ],
      },
      {
        kind: 'p',
        text: 'Some boxes also have a small `How to` button after their description. It opens the guide at the part about that box.',
      },
      {
        kind: 'fold',
        title: 'I cannot see the question mark',
        body: [
          {
            kind: 'p',
            text: 'On a narrow screen the icons fold into the menu with three dots in the same place. `Help for this page` is in there.',
          },
        ],
      },
      { kind: 'seealso', items: ['before-you-publish', 'edit-a-page'] },
    ],
  },
  {
    slug: 'before-you-publish',
    category: 'Start here',
    title: 'Check a page before you publish',
    icon: 'activity',
    lead: 'A last look that catches what is easy to miss. None of it stops you publishing.',
    diy: 'self',
    checked: CHECKED,
    body: [
      {
        kind: 'steps',
        items: [
          'Open the page. If something is left to do, a small pill at the foot of the page says how many things.',
          'Click it, or click `Ready to publish` in the row of icons at the top right.',
          'A list opens beside the page: what is done, and what is worth fixing.',
          'Click `Show me` on a line to jump to the box it means.',
          'Press `Publish` when you are happy.',
        ],
      },
      { kind: 'h', text: 'Read it through yourself' },
      {
        kind: 'checklist',
        items: [
          'The dates, times and names are right.',
          'Every link goes where it says.',
          'Each picture has a few words saying what it shows.',
          'It reads well on a phone. In `Live preview`, switch to `Phone`.',
        ],
      },
      {
        kind: 'fold',
        title: 'What Before you publish adds',
        body: [
          {
            kind: 'p',
            text: '`Before you publish`, in the same row of icons, looks further: links to things that are not published yet, facts still marked as not confirmed, and example words left over from a template. It updates as you type.',
          },
        ],
      },
      { kind: 'seealso', items: ['help-panel', 'writing-help', 'share-a-preview'] },
    ],
  },

  // ── Pages and words ────────────────────────────────────────────────────────
  {
    slug: 'edit-a-page',
    category: 'Pages and words',
    title: 'Change the words on a page',
    icon: 'document',
    lead: 'Click the words on the real page, type, and publish.',
    diy: 'self',
    checked: CHECKED,
    body: [
      { kind: 'path', items: ['Live preview'], link: { tool: 'presentation' } },
      {
        kind: 'steps',
        items: [
          'Open `Live preview` in the menu.',
          'Click `All pages` and pick the page. The real page opens, with your unpublished changes on it.',
          'Turn on `Edit mode`, above the page.',
          'Click the words you want to change. The box that holds them opens beside the page.',
          'Type. The page changes as you go.',
          'Press `Publish`.',
        ],
      },
      { kind: 'h', text: 'How a page is built' },
      {
        kind: 'p',
        text: 'A page is a stack of **sections**: a banner, some text, a row of photos. You change what is inside a section, and the design takes care of colors and spacing. To add, move or remove one, see [Add, move or remove a section](guide:add-a-section).',
      },
      { kind: 'h', text: 'Without the preview' },
      {
        kind: 'p',
        text: 'You can also open the page from `Content`, then `Pages`. Click a section in the list and its boxes open in a window: `Words`, `Pictures` and `Look`, with arrows at the top to go to the next section.',
      },
      {
        kind: 'fold',
        fix: true,
        title: 'I click words in the preview and nothing opens',
        body: [
          {
            kind: 'p',
            text: 'Check that `Edit mode` is on. When it is off, the page works like the website, so a click follows the link instead. If the page looks stuck, press the round arrow, `Reload the preview`.',
          },
        ],
      },
      { kind: 'seealso', items: ['add-a-section', 'images-and-alt', 'before-you-publish'] },
    ],
  },
  {
    slug: 'add-a-page',
    category: 'Pages and words',
    title: 'Add a new page',
    icon: 'add',
    lead: 'Start from a layout that is already filled in, then make it yours.',
    diy: 'self',
    checked: CHECKED,
    takes: 'About 15 minutes for a short page',
    ready: [
      'The words, even a rough draft',
      'One or two photos',
      'A short web address, like visit-us',
    ],
    body: [
      { kind: 'path', items: ['New', 'Page'], link: { create: 'page' } },
      {
        kind: 'steps',
        items: [
          'Click `New` at the top, then `Page`.',
          'Pick a starting point. [Start a page from a template](guide:page-templates) says what each one gives you.',
          'Type the `Page title`.',
          {
            text: 'Under `Web address`, click `Generate`.',
            see: 'the end of the address, made from the title.',
          },
          'Replace the example words, and add or remove sections until it says what you want.',
          'Press `Publish`.',
        ],
      },
      {
        kind: 'callout',
        tone: 'caution',
        title: 'Settle the web address before you publish.',
        text: 'People save and share addresses. You can change one later (the old one keeps working), but a short, plain address from the start is best.',
      },
      { kind: 'h', text: 'Put it in the menu' },
      {
        kind: 'p',
        text: 'A new page is not in any menu yet. In `Live preview`, open `All pages`, click the three dots beside your page and choose `Add to menu`. Then publish the page. Pages that are there already say `In menu`, and the same three dots take them out.',
      },
      {
        kind: 'p',
        text: 'The footer works from the page itself: click the `Menu placement` tab, turn on `Show in the footer`, and publish.',
      },
      {
        kind: 'fold',
        fix: true,
        title: 'It says the web address is already used',
        body: [
          {
            kind: 'p',
            text: 'Another page has that address, or the website keeps it for a page of its own. Add a word to make it different, like **visit-us** instead of **visit**.',
          },
        ],
      },
      { kind: 'seealso', items: ['page-templates', 'add-a-section', 'publish-later'] },
    ],
  },
  {
    slug: 'page-templates',
    category: 'Pages and words',
    title: 'Start a page from a template',
    icon: 'blocks',
    lead: 'A new page can begin with its sections in place and example words in every box.',
    diy: 'self',
    checked: CHECKED,
    body: [
      {
        kind: 'p',
        text: 'When you make a new page, a window asks what to start from. These are the ones people use most:',
      },
      {
        kind: 'table',
        head: ['Template', 'What you get'],
        rows: [
          ['`Simple page`', 'A heading, then text. Right for most pages.'],
          [
            '`Landing page`',
            'A banner, a picture with text, three numbers, a quote and a button. Good for one event or one offer.',
          ],
          ['`Questions page`', 'Questions that open to their answers, then a way to ask more.'],
          ['`Event page`', 'When and where, the schedule, and what to expect.'],
          ['`Blank page`', 'Nothing. You add every section yourself.'],
        ],
      },
      { kind: 'h', text: 'Replace the example words' },
      {
        kind: 'p',
        text: 'Example text starts with the word **Example:** so it is easy to spot. Type over it. A section that still has some shows a yellow warning, so you notice before visitors do.',
      },
      {
        kind: 'callout',
        tone: 'primary',
        title: 'A template is only a starting point.',
        text: 'Once the page is made it is yours. Changing it never touches the template or any other page.',
      },
      { kind: 'seealso', items: ['add-a-page', 'add-a-section', 'reuse-sections'] },
    ],
  },
  {
    slug: 'rename-a-page',
    category: 'Pages and words',
    title: "Change a page's name or address",
    icon: 'arrow',
    lead: 'The Studio keeps the old address working, so saved links still arrive.',
    diy: 'self',
    checked: CHECKED,
    body: [
      { kind: 'h', text: 'Change the name only' },
      {
        kind: 'p',
        text: 'Change the `Page title` and publish. The address stays the same, so nothing else needs doing.',
      },
      { kind: 'h', text: 'Change the address too' },
      {
        kind: 'steps',
        items: [
          'Open the page and find `Web address`.',
          'Type the new one, or click `Generate` to make it from the title.',
          'Press `Publish`. A note says `Old link kept working`: anyone using the old address is sent to the new one.',
        ],
      },
      { kind: 'h', text: 'Send some other address to a page' },
      {
        kind: 'p',
        text: 'For an address from an old website, or a misspelling on a flyer:',
      },
      {
        kind: 'path',
        items: ['Content', 'Pages', 'Redirects'],
        link: { pane: 'pages;redirect' },
      },
      {
        kind: 'steps',
        items: [
          'Start a new redirect.',
          'Under `Old address`, type what people are using, starting with a slash, like **/old-page**.',
          'Under `Send them to`, type where they should go, like **/contact/**.',
          'Press `Publish`. It works after the next website update.',
        ],
      },
      {
        kind: 'callout',
        tone: 'positive',
        title: 'Leave old redirects alone.',
        text: 'They cost nothing, and each one is a visitor who still arrives.',
      },
      { kind: 'seealso', items: ['short-links', 'keep-links-working'] },
    ],
  },
  {
    slug: 'publish-later',
    category: 'Pages and words',
    title: 'Publish something later',
    icon: 'clock',
    lead: 'Get a page ready now and let it publish itself.',
    diy: 'self',
    checked: CHECKED,
    body: [
      {
        kind: 'steps',
        items: [
          'Open the page and click its `Publishing` tab.',
          'Under `Publish automatically at`, pick the day and time.',
          'Leave it there. Do not press `Publish`, which would publish it now.',
          'The pill at the top says `Scheduled`, and the page is listed under `Coming up` on Home.',
        ],
      },
      {
        kind: 'p',
        text: 'It publishes within a few hours after the time you picked, now and then up to a day. If the time matters, publish it yourself. To call it off, empty the box before then.',
      },
      {
        kind: 'callout',
        tone: 'caution',
        title: 'This works on drafts.',
        text: 'If the page is already on the website, it stays as it is until the time comes, and then your new version takes over.',
      },
      { kind: 'seealso', items: ['add-a-page', 'take-it-down', 'website-status'] },
    ],
  },
  {
    slug: 'take-it-down',
    category: 'Pages and words',
    title: 'Take something off the website',
    icon: 'trash',
    lead: 'Put a page away, or throw out a post you no longer need. You can bring either back.',
    diy: 'self',
    checked: CHECKED,
    body: [
      { kind: 'h', text: 'A page you built' },
      {
        kind: 'steps',
        items: [
          'Open the page and click the three dots beside `Publish` at the bottom right.',
          'Choose `Archive`. The page says `Archived, but still on the website until you publish`.',
          'Press `Publish`, or `Publish now` in the note that comes up. Visitors stop seeing it a few minutes later.',
        ],
      },
      {
        kind: 'p',
        text: 'To bring it back, open it from the `Archived` tab of the list, choose `Restore` in the same menu, and publish.',
      },
      { kind: 'h', text: 'Anything in a list: an announcement, a post' },
      {
        kind: 'table',
        head: ['Choose', 'When'],
        rows: [
          [
            '`Take off the website`',
            'You may want it again. Visitors stop seeing it and your words stay as a draft.',
          ],
          ['`Move to Trash`', 'You are done with it. It leaves the list and waits in the Trash.'],
        ],
      },
      {
        kind: 'p',
        text: 'Both are behind the three dots beside `Publish`. In a list you can also tick several rows and press `Move to Trash` once.',
      },
      { kind: 'h', text: 'Bring something back from the Trash' },
      {
        kind: 'steps',
        items: [
          'Open `Content`, then `Trash`.',
          'Open the thing you want and press `Bring it back`.',
          'It goes back where it was, and back on the website if it was there before.',
        ],
      },
      {
        kind: 'fold',
        fix: true,
        title: 'I deleted something by mistake',
        body: [
          {
            kind: 'p',
            text: 'Look in `Content`, then `Trash`, and press `Bring it back`. Just now? The note that came up has an `Undo` button. If it is in neither place, see [Go back to an earlier version](guide:earlier-versions).',
          },
        ],
      },
      {
        kind: 'fold',
        title: 'It says this cannot go in the Trash yet',
        body: [
          {
            kind: 'p',
            text: 'Something else on the website still uses it, and the message names what. Take it out of there first, publish that, then try again.',
          },
        ],
      },
      { kind: 'seealso', items: ['earlier-versions', 'publish-later'] },
    ],
  },
  {
    slug: 'writing-help',
    category: 'Pages and words',
    title: 'Get help with the words',
    icon: 'post',
    lead: 'A suggested description, summary or tidier paragraph, for you to use, change or ignore.',
    diy: 'self',
    checked: CHECKED,
    body: [
      {
        kind: 'steps',
        items: [
          'Write the page first. Suggestions are made from the words already on it.',
          'Under the box you are filling in, click the button that starts with Suggest, like `Suggest a Google description`. In the main text, click into a paragraph and `Improve this paragraph` appears under it.',
          'Read the suggestion, and change any of it in the box it comes in.',
          'Click `Use this` to put it in, `Try again` for another, or `No thanks`.',
        ],
      },
      {
        kind: 'callout',
        tone: 'caution',
        title: 'Check the facts.',
        text: 'An AI writes these from your own words. It is told not to invent anything, but read each one before you use it, above all times, dates and names.',
      },
      {
        kind: 'fold',
        title: 'It only offers to copy the words',
        body: [
          {
            kind: 'p',
            text: 'The paragraph has bold words or a link in it, which putting the suggestion straight in would lose. Click `Copy the words` and paste what you want yourself.',
          },
        ],
      },
      {
        kind: 'fold',
        title: 'I do not see the buttons',
        body: [
          {
            kind: 'p',
            text: `Writing help is not switched on for this website. Ask ${SITE.contactName} if you would like it. With it on, each person can ask for about 30 suggestions an hour.`,
          },
        ],
      },
      { kind: 'seealso', items: ['seo-fields', 'images-and-alt'] },
    ],
  },
  {
    slug: 'post-an-announcement',
    category: 'Pages and words',
    title: 'Put a message across the top of every page',
    icon: 'notice',
    lead: 'An announcement is one short line everybody sees, until the day you pick.',
    diy: 'self',
    checked: CHECKED,
    body: [
      { kind: 'path', items: ['Quick update'], link: { tool: 'quick-update' } },
      {
        kind: 'steps',
        items: [
          'Open `Quick update` and pick `Put up a banner message`.',
          'Type the message. One sentence is plenty.',
          'Under `Take it down after`, pick when it should go.',
          'Press `Put it on the website`. It shows on every page after the next update.',
        ],
      },
      { kind: 'h', text: 'Change it, or take it down early' },
      {
        kind: 'path',
        items: ['Content', 'Announcements'],
        link: { pane: 'content;announcement' },
      },
      {
        kind: 'p',
        text: 'Open the announcement. Here you can also add a link, pick a `Style` (urgent is red, for closures), or turn off `Enabled` to take it down now. Then publish.',
      },
      {
        kind: 'callout',
        tone: 'tip',
        title: 'Always set an end.',
        text: 'A message about last month tells visitors that nobody is looking after the website.',
      },
      { kind: 'seealso', items: ['put-up-a-popup', 'hours-and-address'] },
    ],
  },
  {
    slug: 'put-up-a-popup',
    category: 'Pages and words',
    title: 'Put up a popup',
    icon: 'info',
    lead: 'A box over the page with a short message and one button, for the few big things each year.',
    diy: 'self',
    checked: CHECKED,
    body: [
      { kind: 'path', items: ['Content', 'Popups'], link: { pane: 'content;popup' } },
      {
        kind: 'steps',
        items: [
          'Start a new popup.',
          'Type a short `Heading` and a `Message` of a sentence or two.',
          'If there is a page with the details, fill in `Button`. Add a `Picture` if you like.',
          'Set `Show until` to the last day it should show. Set `Show from` if it should wait.',
          'Under `Which pages`, pick `Every page`, `Home page only` or `Only the pages I choose`.',
          'Under `How often`, pick `Once per visitor` for most popups.',
          'Press `Publish`.',
        ],
      },
      {
        kind: 'callout',
        tone: 'primary',
        title: 'Use it rarely.',
        text: 'A popup interrupts. For everyday news, [a message across the top of the page](guide:post-an-announcement) is kinder.',
      },
      {
        kind: 'fold',
        title: 'When visitors see it',
        body: [
          {
            kind: 'bullets',
            items: [
              'It waits until someone has been on the page a few seconds and started scrolling.',
              'They can close it with the X, the Escape key or a tap outside it, and it remembers. If you change the popup, everyone sees it again.',
              'Only one shows at a time. If two are on for the same days, the Studio warns you and the newer one wins.',
            ],
          },
        ],
      },
      { kind: 'seealso', items: ['post-an-announcement'] },
    ],
  },

  // ── Sections ───────────────────────────────────────────────────────────────
  {
    slug: 'add-a-section',
    category: 'Sections',
    title: 'Add, move or remove a section',
    icon: 'blocks',
    lead: 'Sections are the bands a page is built from. Change their order any time.',
    diy: 'self',
    checked: CHECKED,
    body: [
      { kind: 'h', text: 'Add one' },
      {
        kind: 'steps',
        items: [
          'Open the page and go to its `Sections`.',
          'Click `Add a section`, at the end of the list. To put it between two others, point at the gap and click `Add a section here`.',
          'A window shows a picture of every kind. Pick one under `Suggested for this page`, choose a kind on the left, or type in the search box: **photos**, **hours**, **map**.',
          'Click it. It goes on the page and its boxes open.',
          'Fill it in, then press `Publish`.',
        ],
      },
      { kind: 'h', text: 'Move one' },
      {
        kind: 'p',
        text: 'Drag it by the dots at its left edge, or use its arrows, `Move up` and `Move down`.',
      },
      { kind: 'h', text: 'Copy or remove one' },
      {
        kind: 'p',
        text: 'Click the three dots on the section. `Duplicate` puts a copy below it. `Remove` takes it off the page. Nothing changes for visitors until you publish.',
      },
      { kind: 'h', text: 'Do it beside the real page' },
      {
        kind: 'p',
        text: 'In `Live preview`, open the page and click `This page`. The same list of sections sits beside the page, with the same buttons, and you see each move as you make it.',
      },
      {
        kind: 'fold',
        title: 'Take a section to another page',
        body: [
          {
            kind: 'p',
            text: 'On the section, click the three dots and `Copy`. On the other page, click the three dots at the top of its list of sections and choose `Paste field`. To keep a section for good, [save it](guide:reuse-sections).',
          },
        ],
      },
      {
        kind: 'fold',
        fix: true,
        title: 'I removed the wrong section',
        body: [
          {
            kind: 'p',
            text: 'Click the three dots beside `Publish` at the bottom right and choose `Undo last change`. It steps back one change at a time.',
          },
        ],
      },
      { kind: 'seealso', items: ['section-looks', 'reuse-sections', 'edit-a-page'] },
    ],
  },
  {
    slug: 'section-looks',
    category: 'Sections',
    title: 'Change how a section looks',
    icon: 'brandKit',
    lead: 'Make one section stand out, or keep one plain, without picking colors.',
    diy: 'self',
    checked: CHECKED,
    body: [
      {
        kind: 'p',
        text: 'The page already takes turns between plain and soft bands, so most sections never need this. Use it for the few that do.',
      },
      {
        kind: 'table',
        head: ['Look', 'What it does'],
        rows: [
          ['`Standard`', 'Follows the turns. Every section starts here.'],
          [
            '`Quiet`',
            'Always the plain page color. Good after a busy section, or to let two short ones read as one.',
          ],
          [
            '`Feature`',
            'The deep brand color with light words. Once or twice a page, for what matters most.',
          ],
        ],
      },
      { kind: 'h', text: 'Change one' },
      {
        kind: 'steps',
        items: [
          'Open the page and click the section.',
          'Click the `Look` tab and pick one. The little picture beside each shows the band.',
          'See it in the preview, then press `Publish`.',
        ],
      },
      {
        kind: 'fold',
        title: 'I picked Feature and it still looks plain',
        body: [
          {
            kind: 'p',
            text: 'Two dark bands never touch. If the section sits next to another dark one (another Feature, a photo banner, the closing button band), the website shows it as Standard. Move it, or feature a different one.',
          },
        ],
      },
      {
        kind: 'fold',
        title: 'There is no Look tab',
        body: [
          {
            kind: 'p',
            text: 'Some kinds of section have only one look. There is no color picker anywhere, on purpose: the looks are the colors the design was made with, checked for easy reading.',
          },
        ],
      },
      { kind: 'seealso', items: ['add-a-section', 'edit-a-page'] },
    ],
  },
  {
    slug: 'reuse-sections',
    category: 'Sections',
    title: 'Use a section on other pages',
    icon: 'copy',
    lead: 'Save a section once, then add a copy of it to any page.',
    diy: 'self',
    checked: CHECKED,
    body: [
      { kind: 'h', text: 'Save one' },
      {
        kind: 'steps',
        items: [
          'Open the page that has the section you like.',
          'Click the three dots beside `Publish` at the bottom right, and choose `Save a section as preset...`.',
          'Pick the section and give it a name you will know later.',
          'Click `Save section`.',
        ],
      },
      { kind: 'h', text: 'Add it to a page' },
      {
        kind: 'steps',
        items: [
          'Open the other page and click `Add a section`.',
          'On the left of the window, click `Saved sections`.',
          'Find yours and click `Add a copy`.',
        ],
      },
      {
        kind: 'callout',
        tone: 'primary',
        title: 'A copy is yours to change.',
        text: 'Changing it on one page never changes the saved one or any other page. For a section that stays the same everywhere, see [Keep a section the same on every page](guide:synced-sections).',
      },
      {
        kind: 'fold',
        title: 'Keep several sections together',
        body: [
          {
            kind: 'p',
            text: 'Open the saved section under `Content`, `Pages`, `Saved sections`. Add more sections to it there, then publish it. They go onto a page as one group.',
          },
        ],
      },
      { kind: 'seealso', items: ['synced-sections', 'add-a-section'] },
    ],
  },
  {
    slug: 'synced-sections',
    category: 'Sections',
    title: 'Keep a section the same on every page',
    icon: 'sync',
    lead: 'Change it once and every page that uses it changes.',
    diy: 'self',
    checked: CHECKED,
    body: [
      {
        kind: 'p',
        text: 'A **synced section** shows a saved section, live. Good for a band that must say the same thing everywhere, like opening times.',
      },
      { kind: 'h', text: 'Add one' },
      {
        kind: 'steps',
        items: [
          '[Save the section](guide:reuse-sections#Save one) first, then open it under `Content`, `Pages`, `Saved sections` and press `Publish`.',
          'Open the page it should go on and click `Add a section`.',
          'Click `Saved sections`, find yours and click `Add synced`.',
          'Press `Publish`.',
        ],
      },
      { kind: 'h', text: 'Change it everywhere' },
      {
        kind: 'path',
        items: ['Content', 'Pages', 'Saved sections'],
        link: { pane: 'pages;sectionPreset' },
      },
      {
        kind: 'p',
        text: 'Open the saved section, change it and publish. Every page that shows it follows at the next website update.',
      },
      {
        kind: 'callout',
        tone: 'caution',
        title: 'It really does change everywhere.',
        text: 'If one page needs different words, remove the synced section from that page and add a copy instead.',
      },
      {
        kind: 'fold',
        title: 'Add synced is greyed out',
        body: [
          {
            kind: 'p',
            text: 'The saved section has not been published yet. Open it, press `Publish`, and come back.',
          },
        ],
      },
      { kind: 'seealso', items: ['reuse-sections', 'add-a-section'] },
    ],
  },
  {
    slug: 'add-a-widget',
    category: 'Sections',
    title: 'Add a widget from another website or an AI',
    icon: 'code',
    lead: 'A booking form, a map, a countdown: anything that comes as a link or a piece of code.',
    diy: 'mixed',
    checked: CHECKED,
    body: [
      {
        kind: 'steps',
        items: [
          'Open the page and click `Add a section`.',
          'Type **code** in the search box and pick `Something from another site`.',
          'Paste what you were given into the box at the top, `Paste a link or embed code here`, and click `Use this`. The rest fills itself in.',
          'Open `Live preview` and look at the page. The widget runs there just as it will on the website.',
          'Press `Publish`.',
        ],
      },
      { kind: 'h', text: 'Ask an AI to make one' },
      {
        kind: 'p',
        text: 'Describe what you want, then add this sentence: _"Give me a single self-contained HTML snippet with inline CSS and JS, no external build step."_ You get one piece of code. Paste it into `Custom code`.',
      },
      {
        kind: 'callout',
        tone: 'positive',
        title: 'It runs in its own box.',
        text: 'The code cannot change the rest of the website or see anything private. The box grows to fit what is inside it.',
      },
      {
        kind: 'fold',
        fix: true,
        title: 'The widget on my page does not work',
        body: [
          {
            kind: 'bullets',
            items: [
              'If an AI wrote it, ask it to fix it, and say the code runs **inside a sandboxed iframe with no access to cookies, localStorage or the parent page**.',
              'A yellow warning under the box means the code tries to reach outside it. That part will not work.',
              'A widget cannot remember anything between visits. For sign-ups, use one of the website forms instead.',
            ],
          },
        ],
      },
      {
        kind: 'fold',
        title: 'The switch called Runs directly on the page',
        body: [
          {
            kind: 'p',
            text: `Some giving and booking services only work with \`Runs directly on the page\` turned on. With it on, the code can do anything the website can, including watching what a signed-in editor does. Leave it off unless a service you trust tells you to, and ask ${SITE.contactName} if you are not sure. The Checkup lists every page where it is on.`,
          },
        ],
      },
      { kind: 'seealso', items: ['add-a-section', 'edit-a-page'] },
    ],
  },
  {
    slug: 'rsvps',
    category: 'Sections',
    title: 'Let people say they are coming',
    icon: 'check',
    lead: 'Add an RSVP section to an event page and see who replied.',
    diy: 'self',
    checked: CHECKED,
    body: [
      { kind: 'h', text: 'Put it on the page' },
      {
        kind: 'steps',
        items: [
          "Open the event's page, click `Add a section` and pick `RSVP`.",
          'Fill in `Event name` and `When it starts`.',
          'If there is a limit, fill in `How many places`, and turn on `Keep a waiting list when it is full?` if you want one.',
          'Under `Your questions`, add only what you will use, like allergies.',
          'Press `Publish`.',
        ],
      },
      { kind: 'h', text: 'See who is coming' },
      { kind: 'path', items: ['RSVPs'], link: { tool: 'rsvps' } },
      {
        kind: 'p',
        text: 'Each event lists who replied and how many are coming with them. `Download for a spreadsheet` gives you a list that opens in Excel or Google Sheets.',
      },
      {
        kind: 'fold',
        title: 'When replies stop',
        body: [
          {
            kind: 'p',
            text: 'The form closes when the event starts, or at the time in `Stop taking replies at`. When the places are gone it offers the waiting list, or says the event is full.',
          },
        ],
      },
      {
        kind: 'fold',
        title: 'It costs money to come',
        body: [
          {
            kind: 'p',
            text: 'This form does not take payments. Say where to pay in `A line under the heading`.',
          },
        ],
      },
      { kind: 'seealso', items: ['add-a-section', 'messages'] },
    ],
  },

  // ── Pictures ───────────────────────────────────────────────────────────────
  {
    slug: 'images-and-alt',
    category: 'Pictures',
    title: 'Add or change a picture',
    icon: 'image',
    lead: 'Put the picture in, then write the one line that says what it shows.',
    diy: 'self',
    checked: CHECKED,
    body: [
      {
        kind: 'steps',
        items: [
          'Open the page and click the section with the picture, then its `Pictures` tab.',
          'For an empty box, drag a picture onto it, or click `Upload`. Click `Select` to use one you have uploaded before.',
          'To change a picture, click the three dots on it. `Upload` or `Select` puts another in its place.',
          'Fill in `Alt text`.',
          'Press `Publish`.',
        ],
      },
      { kind: 'h', text: 'What alt text is' },
      {
        kind: 'p',
        text: 'One plain sentence saying what the picture shows, for somebody who cannot see it. It is read aloud to them, and Google reads it too. Write "Volunteers packing boxes at long tables", not "IMG_4471".',
      },
      {
        kind: 'callout',
        tone: 'positive',
        title: 'Upload the biggest one you have.',
        text: 'The website makes every size it needs. A picture you shrank first only looks worse.',
      },
      {
        kind: 'fold',
        fix: true,
        title: 'The website cuts off part of my picture',
        body: [
          {
            kind: 'p',
            text: 'Point at the picture in its box and click the crop button, `Crop image`. Move the circle onto the part that must always show, like a face, and publish.',
          },
        ],
      },
      { kind: 'seealso', items: ['post-a-photo', 'logo-and-icon', 'writing-help'] },
    ],
  },
  // PORTS.md card 168: the logo and square icon uploads in Site settings.
  {
    slug: 'logo-and-icon',
    category: 'Pictures',
    title: 'Change the logo or the icon',
    icon: 'brandKit',
    lead: 'Only needed if your logo changes. The website already has one.',
    diy: 'self',
    checked: CHECKED,
    body: [
      {
        kind: 'path',
        items: ['Content', 'Site settings', 'Identity & contact'],
        link: { doc: 'siteSettings', field: 'logo' },
      },
      {
        kind: 'steps',
        items: [
          'For the logo at the top of every page, upload it to `Logo`. An SVG file is best, or a PNG at least 560 pixels wide with the spare space trimmed off.',
          'For the small picture in a browser tab and on a phone, upload a square one to `Square icon`, at least 512 by 512 pixels.',
          'Look at the preview under each box.',
          'Press `Publish`.',
        ],
      },
      {
        kind: 'fold',
        title: 'Go back to the old one',
        body: [
          {
            kind: 'p',
            text: 'Empty the box and publish. The website goes back to the logo and icon it came with.',
          },
        ],
      },
      {
        kind: 'fold',
        title: 'The browser tab still shows the old icon',
        body: [
          {
            kind: 'p',
            text: 'Browsers hold on to that picture for a day or so. Give it time, or look on another device.',
          },
        ],
      },
      { kind: 'seealso', items: ['images-and-alt', 'menus-and-footer'] },
    ],
  },

  // ── Sharing and links ──────────────────────────────────────────────────────
  // Workflow tools (PORTS.md card 117).
  {
    slug: 'share-a-preview',
    category: 'Sharing and links',
    title: 'Show someone a page before it goes live',
    icon: 'play',
    lead: 'A private link to your draft that works for a few days. They need no login.',
    diy: 'self',
    checked: CHECKED,
    body: [
      {
        kind: 'steps',
        items: [
          'Open the page you are working on.',
          'Click the three dots beside `Publish` at the bottom right and choose `Share a preview`.',
          'Pick how long the link should work.',
          'Click `Make the link`, then `Copy`, and paste it into an email or a message.',
        ],
      },
      {
        kind: 'callout',
        tone: 'primary',
        title: 'The link is shown once.',
        text: 'Copy it right away. If you lose it, make another.',
      },
      { kind: 'h', text: 'Stop a link early' },
      {
        kind: 'p',
        text: 'Open `Share a preview` on the same page. Under `Links for this page that still work`, click `Stop this link`.',
      },
      {
        kind: 'fold',
        title: 'It says preview links are not set up',
        body: [
          {
            kind: 'p',
            text: 'Use `Copy share link` instead. It is behind the three dots beside `Publish`, and the link works for about an hour.',
          },
        ],
      },
      { kind: 'seealso', items: ['before-you-publish', 'make-a-page-private'] },
    ],
  },
  // Private pages (PORTS.md card 122).
  {
    slug: 'make-a-page-private',
    category: 'Sharing and links',
    title: 'Make a page private',
    icon: 'privacy',
    lead: 'Keep a page off Google and the menus, or put it behind a password.',
    diy: 'self',
    checked: CHECKED,
    body: [
      { kind: 'h', text: 'Hidden: anyone with the link can open it' },
      {
        kind: 'p',
        text: 'Good for a page you only send to some people. It stays off Google, the menus and the site search, but it is not secret.',
      },
      {
        kind: 'steps',
        items: [
          'Open the page and click its `Search & sharing` tab.',
          'Turn on `Hide this page from Google and the menus`.',
          'Press `Publish`, and send people the address.',
        ],
      },
      { kind: 'h', text: 'Private: only people with the password can see it' },
      {
        kind: 'path',
        items: ['Content', 'Pages', 'Private pages'],
        link: { pane: 'pages;privatePage' },
      },
      {
        kind: 'steps',
        items: [
          'Start a new private page. Give it a title, and click `Generate` under `Web address`.',
          'Add sections, the same way as on any other page.',
          'Click the `Password` tab, type a password and click `Save password`. Write it down somewhere safe: nobody can look it up later.',
          'Press `Publish`. Copy the address shown under the password and send both to the people who need them.',
        ],
      },
      {
        kind: 'callout',
        tone: 'caution',
        title: 'Pictures are less private than words.',
        text: 'The words are locked away. A picture could still be found by somebody determined, so keep anything truly sensitive as text, and do not count on a private page to protect photos of children.',
      },
      {
        kind: 'fold',
        title: 'Change the password, and what visitors see',
        body: [
          {
            kind: 'bullets',
            items: [
              'Type a new one and click `Change password`. Everybody is asked for it again.',
              'Somebody who gets it right is not asked again on that device for two weeks.',
              'After too many wrong tries the page asks them to wait a while.',
              'A private page changes the moment you publish. There is no update to wait for.',
            ],
          },
        ],
      },
      { kind: 'seealso', items: ['share-a-preview', 'seo-fields'] },
    ],
  },
  {
    slug: 'seo-fields',
    category: 'Sharing and links',
    title: 'What people see on Google',
    icon: 'search',
    lead: 'The title and the two lines under it, and the card when somebody shares a link.',
    diy: 'self',
    checked: CHECKED,
    body: [
      {
        kind: 'steps',
        items: [
          'Open the page and click its `Search & sharing` tab. On the main pages the tab is called `SEO`.',
          'Type a `SEO description`: one or two sentences to a person, saying what the page is for.',
          'Leave `SEO title` empty unless you want something other than the page title.',
          'Look at `In Google` to see how it reads.',
          'Press `Publish`.',
        ],
      },
      {
        kind: 'callout',
        tone: 'tip',
        title: 'About 150 characters is right.',
        text: 'Google cuts off anything much longer, so put the important words first.',
      },
      {
        kind: 'fold',
        title: 'Google shows something else',
        body: [
          {
            kind: 'p',
            text: 'It can take days to notice a change, and it sometimes picks its own words when it thinks they answer the search better. What you write is a strong hint, not an order.',
          },
        ],
      },
      { kind: 'seealso', items: ['writing-help', 'make-a-page-private', 'site-search'] },
    ],
  },
  {
    slug: 'keep-links-working',
    category: 'Sharing and links',
    title: 'Fix a broken link',
    icon: 'redirect',
    lead: 'What the Checkup says about links and headings, and what to do about each.',
    diy: 'self',
    checked: CHECKED,
    body: [
      { kind: 'path', items: ['Checkup'], link: { tool: 'checkup' } },
      {
        kind: 'p',
        text: 'Once a week the website tries every link to another website. Anything that has stopped working is listed in the `Checkup`, with a button that opens the page it is on.',
      },
      {
        kind: 'table',
        head: ['What it found', 'What to do'],
        rows: [
          ['`A link to another website is broken`', 'Put in the right address, or take it out.'],
          [
            '`Links to a page that is not there`',
            'Pick the page from the list instead of typing its address.',
          ],
          [
            '`Link words do not say where they go`',
            'Change "click here" to words like "Our opening hours". Some people hear the links on their own.',
          ],
          [
            '`Headings skip a size`',
            'Use the bigger heading first, then the next size down under it.',
          ],
          [
            '`No menu or page links here`',
            'Add the page to a menu, or link to it from another page. If it is meant to be quiet, [hide it](guide:make-a-page-private).',
          ],
          [
            '`Google title or description too long`',
            'Shorten it so the important words come first.',
          ],
        ],
      },
      {
        kind: 'fold',
        title: 'Links it cannot test',
        body: [
          {
            kind: 'p',
            text: 'A few websites, some social media among them, turn automatic checks away. Those are not listed as broken. Open them yourself now and then.',
          },
        ],
      },
      { kind: 'seealso', items: ['housekeeping', 'rename-a-page'] },
    ],
  },

  // ── Housekeeping ───────────────────────────────────────────────────────────
  // Card 196: the business facts and opening hours (docs/agent/business-facts.md).
  {
    slug: 'hours-and-address',
    category: 'Housekeeping',
    title: 'Change your hours or address',
    icon: 'clock',
    lead: 'Type them once. Every place on the website that shows them follows.',
    diy: 'self',
    checked: CHECKED,
    body: [
      { kind: 'h', text: 'A holiday or a closure' },
      {
        kind: 'steps',
        items: [
          'Open `Quick update` and pick `Change the hours for a day`.',
          'Pick the day, and the last day if it is more than one.',
          'Choose `Closed all day` or `Different hours`, and say why if you like.',
          'Press `Put it on the website`.',
        ],
      },
      {
        kind: 'p',
        text: 'The website shows it on those days and goes back to your usual hours by itself. You never touch your usual hours for this.',
      },
      { kind: 'h', text: 'Your usual hours and your address' },
      { kind: 'path', items: ['Content', 'Business info'], link: { doc: 'businessInfo' } },
      {
        kind: 'p',
        text: 'Change `Opening hours` or `Street address` and publish. The phone number and email are in [Site settings](guide:menus-and-footer), and the phone number also has its own job in `Quick update`.',
      },
      {
        kind: 'fold',
        title: 'I am not sure of a fact yet',
        body: [
          {
            kind: 'p',
            text: 'Untick the box that says it is confirmed, like `The address is confirmed`. The website marks it as "To confirm" and keeps it out of search results, and the Checkup reminds you until you tick it again.',
          },
        ],
      },
      {
        kind: 'fold',
        title: 'How Open now works',
        body: [
          {
            kind: 'p',
            text: 'The website works it out from your hours and your own time zone each time somebody looks. There is nothing to switch on or off.',
          },
        ],
      },
      { kind: 'seealso', items: ['post-an-announcement', 'menus-and-footer'] },
    ],
  },
  {
    slug: 'menus-and-footer',
    category: 'Housekeeping',
    title: 'Change the menu or the footer',
    icon: 'menu',
    lead: 'The links across the top and along the bottom of every page.',
    diy: 'self',
    checked: CHECKED,
    body: [
      {
        kind: 'path',
        items: ['Content', 'Site settings', 'Navigation (menus)'],
        link: { doc: 'siteSettings', field: 'navItems' },
      },
      {
        kind: 'steps',
        items: [
          'Open `Site settings` and click the `Navigation (menus)` tab.',
          'For the top menu, look under `Top menu links`. For the bottom of the page, `Footer link columns`.',
          'Click a row to change its words or where it goes. Drag rows to change the order.',
          'To take one out, click the three dots on the row, then `Remove`.',
          'Press `Publish`.',
        ],
      },
      {
        kind: 'p',
        text: 'For a page you built, it is quicker to use the `Menu placement` tab on the page itself. See [Add a new page](guide:add-a-page#Put it in the menu).',
      },
      {
        kind: 'callout',
        tone: 'caution',
        title: 'Short menus work better.',
        text: 'Every link you add makes the others harder to find. If something has to go in, think about what could come out.',
      },
      { kind: 'seealso', items: ['add-a-page', 'logo-and-icon', 'hours-and-address'] },
    ],
  },
  {
    slug: 'messages',
    category: 'Housekeeping',
    title: 'Read messages from the website',
    icon: 'mail',
    lead: 'Everything people send through the forms, in one list.',
    diy: 'self',
    checked: CHECKED,
    body: [
      { kind: 'path', items: ['Messages'], link: { tool: 'messages' } },
      {
        kind: 'p',
        text: 'Every form on the website lands here as well as in email, newest first. Click a name to read the message, and mark it once you have dealt with it, so nobody answers twice.',
      },
      {
        kind: 'table',
        head: ['Mark', 'What it means'],
        rows: [
          ['`New`', 'Nobody has dealt with it yet.'],
          [
            '`Needs a person`',
            'Somebody has to answer it. A message whose email did not go out starts here.',
          ],
          ['`Replied`', 'Answered.'],
          ['`Spam`', 'Junk. Leave it there.'],
        ],
      },
      {
        kind: 'callout',
        tone: 'positive',
        title: 'Prayer requests stay private.',
        text: 'A prayer request shows only that one arrived and when. Its words go to the email address set on the form and are not kept here.',
      },
      {
        kind: 'fold',
        title: 'It says forms are not set up yet',
        body: [
          {
            kind: 'p',
            text: `The website forms have not been switched on. Ask ${SITE.contactName}.`,
          },
        ],
      },
      { kind: 'seealso', items: ['rsvps', 'home-page'] },
    ],
  },
  {
    slug: 'send-the-newsletter',
    category: 'Housekeeping',
    title: 'Send the newsletter',
    icon: 'post',
    lead: 'Write it, publish it, send yourself a test, then send it to everyone.',
    diy: 'self',
    checked: CHECKED,
    body: [
      { kind: 'path', items: ['Content', 'Newsletter'], link: { pane: 'newsletter' } },
      {
        kind: 'steps',
        items: [
          'Open `Newsletter` and start a new issue.',
          'Write the `Subject line` and the `Opening words`, then fill in what you want this time. Leave the rest empty.',
          'Press `Publish`. Only the published issue is sent, so publish again after any change.',
          'Click the three dots beside `Publish` at the bottom right and choose `Send a test to me`. Read it in your own inbox, on your phone too.',
          'Happy? In the same menu choose `Send to everyone`, then `Yes, send it to everyone`. Keep the window open while the count goes up.',
        ],
      },
      {
        kind: 'callout',
        tone: 'caution',
        title: 'An issue goes once and cannot be taken back.',
        text: 'To send a correction, make a new issue.',
      },
      {
        kind: 'fold',
        title: 'The window closed halfway',
        body: [
          {
            kind: 'p',
            text: 'Open the issue and choose `Carry on sending`. Nobody gets it twice.',
          },
        ],
      },
      {
        kind: 'fold',
        title: 'Who gets it',
        body: [
          {
            kind: 'p',
            text: 'People join from the sign-up box on the website and confirm by pressing a link in an email. Every issue has a link at the bottom to leave, so you never remove anybody by hand. Home shows how many people get it.',
          },
        ],
      },
      { kind: 'seealso', items: ['messages', 'post-an-announcement'] },
    ],
  },
  {
    slug: 'housekeeping',
    category: 'Housekeeping',
    title: 'The occasional tidy-up',
    icon: 'check',
    lead: 'Worth ten minutes a few times a year.',
    diy: 'self',
    checked: CHECKED,
    body: [
      {
        kind: 'checklist',
        items: [
          'Open the `Checkup` and fix what is under `Needs doing`.',
          'On Home, look at `Needs you` for drafts nobody finished.',
          'Read the pages you have not touched in a year. Names, dates and hours go stale quietly.',
          'Look at your most visited pages on a phone.',
          'Send yourself a message through the contact form, and check it arrives.',
        ],
      },
      { kind: 'p', text: 'Your ticks are kept in this browser, so you can stop and come back.' },
      {
        kind: 'callout',
        tone: 'caution',
        title: 'Never click "Remove field".',
        text: `It can appear on a page with a box the design no longer uses. It deletes what was in that box for good. Leave it and ask ${SITE.contactName}.`,
      },
      { kind: 'seealso', items: ['keep-links-working', 'reading-your-report'] },
    ],
  },
  {
    slug: 'reading-your-report',
    category: 'Housekeeping',
    title: 'Read your Report',
    icon: 'activity',
    lead: 'How many people came and what they did, next to the same time a year before.',
    diy: 'self',
    checked: CHECKED,
    body: [
      {
        kind: 'steps',
        items: [
          'Open `Report` in the menu. If it is not there, it is not switched on for you.',
          'Pick `Month`, `Quarter` or `Year`, then which one from the list beside it.',
          'The small **i** beside a number says how it is counted.',
        ],
      },
      { kind: 'h', text: 'What the words mean' },
      {
        kind: 'table',
        head: ['It says', 'What it means'],
        rows: [
          [
            'so far',
            'The period is not over. It counts through yesterday and is set against the same days a year before.',
          ],
          ['`Not tracked yet`', 'The website was not counting this then. That is not zero.'],
          [
            '`Not compared: counting was down for part of this time.`',
            'Comparing would be unfair, so it does not.',
          ],
        ],
      },
      { kind: 'h', text: 'Take a chart with you' },
      {
        kind: 'p',
        text: 'Click `More` on a chart. `Save picture` and `Copy numbers` are handy for a meeting; `Enlarge` and `Table` help you read it.',
      },
      {
        kind: 'callout',
        tone: 'primary',
        title: 'A click is not a gift or a sign-up.',
        text: 'A click through to a form or a payment page shows interest. The website cannot see what happened after that.',
      },
      { kind: 'seealso', items: ['home-page', 'site-search'] },
    ],
  },
  {
    slug: 'site-search',
    category: 'Housekeeping',
    title: 'Help visitors search the website',
    icon: 'search',
    lead: 'What the search on your website finds, and how to bring the right page up first.',
    diy: 'self',
    checked: CHECKED,
    body: [
      {
        kind: 'p',
        text: 'If search is switched on, visitors see a magnifying glass at the top of every page. They type a word and get a list of pages.',
      },
      { kind: 'h', text: 'Bring the right page up first' },
      {
        kind: 'bullets',
        items: [
          'Use the words people type. If everyone says "parking", write "parking", not only "where to leave your car".',
          'Give the page a clear heading. It is the title in the list of results.',
          'Try it yourself on the website after you publish.',
        ],
      },
      {
        kind: 'fold',
        title: 'What it looks through',
        body: [
          {
            kind: 'p',
            text: 'The main words of every published page. Not the menu or the footer, not drafts, and not pages you have [hidden from Google](guide:make-a-page-private). New words can be found after the next website update.',
          },
        ],
      },
      {
        kind: 'fold',
        title: 'Switch it on, or change what shows when nothing matches',
        body: [{ kind: 'p', text: `That is set in the website's code. Ask ${SITE.contactName}.` }],
      },
      { kind: 'seealso', items: ['seo-fields', 'edit-a-page'] },
    ],
  },
];

// ── The shared and per-feature guides ────────────────────────────────────────
// The Studio on a phone, posting a photo, earlier versions (PORTS.md card 125).
// Shared by every site (phoneGuides.ts, PORTABLE): keep this line.
guides.push(...phoneGuides(SITE.contactName));
// Adding someone to help: the People tool (card 176). Per site: people.ts.
guides.push(...peopleGuides(SITE.contactName));
// Short links and QR codes (card 171). Per site: links.ts.
guides.push(...linkGuides);

// The newsletter guide goes while the list lives elsewhere (ownNewsletter.ts, card 187). Removed in
// place, after every push above, because other files import `guides` as one array.
if (!OWN_NEWSLETTER) {
  for (let i = guides.length - 1; i >= 0; i--) {
    if (guides[i].slug === OWN_NEWSLETTER_GUIDE) guides.splice(i, 1);
  }
}

/** The pages under "Start here" on the guides home, in order (kit.config.ts guide.start). */
export const GUIDES_TO_START = ['start-here', 'find-your-way', 'edit-a-page', 'images-and-alt'];

/**
 * Which guides "Help for this page" shows for each document type (kit.config.ts
 * guide.forType, PORTS.md card 110). '*' is the fallback for anything unlisted.
 * A site that rewrites its guides rewrites this map with them.
 */
export const GUIDES_FOR_TYPE: Record<string, string[]> = {
  '*': ['edit-a-page', 'help-panel', 'before-you-publish'],
  page: [
    'edit-a-page',
    'add-a-section',
    'before-you-publish',
    'publish-later',
    'writing-help',
    'share-a-preview',
    'rename-a-page',
    'seo-fields',
    'make-a-page-private',
    'take-it-down',
  ],
  privatePage: ['make-a-page-private', 'add-a-section', 'edit-a-page'],
  homePage: ['edit-a-page', 'add-a-section', 'images-and-alt', 'seo-fields'],
  sectionPreset: ['reuse-sections', 'synced-sections'],
  ...(OWN_NEWSLETTER ? { newsletter: [OWN_NEWSLETTER_GUIDE] } : {}),
  siteSettings: ['menus-and-footer', 'logo-and-icon', 'hours-and-address'],
  businessInfo: ['hours-and-address', 'menus-and-footer'],
  announcement: ['post-an-announcement', 'take-it-down'],
  redirect: ['rename-a-page'],
  popup: ['put-up-a-popup'],
  shortLink: ['short-links', 'qr-codes'],
};

/**
 * Which guide section explains a field (kit.config.ts guide.forField, PORTS.md
 * card 134). A field named here, or of a type named here, gets a quiet "How to"
 * chip after its description that opens the guide at that heading (`section`
 * is the text of one of the guide's `{ kind: 'h' }` blocks; leave it out to
 * open at the top). Name fields that mean one thing everywhere: `seoTitle`, not
 * `title`. src/lib/studio-guides.test.ts checks every guide and heading exists.
 * A site that rewrites its guides rewrites this map with them.
 */
export const GUIDE_FOR_FIELD: FieldGuideMap = {
  fields: {
    seoTitle: { guide: 'seo-fields' },
    seoDescription: { guide: 'seo-fields' },
    seoImage: { guide: 'seo-fields' },
    alt: { guide: 'images-and-alt', section: 'What alt text is' },
    pageBuilder: { guide: 'add-a-section', section: 'Add one' },
    slug: { guide: 'rename-a-page', section: 'Change the address too' },
    look: { guide: 'section-looks', section: 'Change one' },
    publishAt: { guide: 'publish-later' },
    hoursChanges: { guide: 'hours-and-address', section: 'A holiday or a closure' },
    password: {
      guide: 'make-a-page-private',
      section: 'Private: only people with the password can see it',
    },
  },
  // Schema type name -> section, for a type used in many places (none yet).
  types: {},
};
