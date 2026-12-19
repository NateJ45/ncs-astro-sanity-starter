<!-- PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file -->

# The Site Guide

The Studio's help, laid out like a wiki (PORTS.md card 242): pages in sections, a contents list beside them, search over
every word, and links between pages. There are no video clips. A clip cannot be searched, skimmed or corrected, and it is
out of date the day a button moves.

A guide is data in the repo, so it cannot be deleted from the Studio and travels with the code. The shared code draws it.
The words are the site's own.

## Where things are

| File                                                       | Whose  | What it is                                                                                  |
| ---------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------- |
| `src/sanity/guides/content.ts` (and any file it adds)      | site   | The guides, the sections in order, which guides go with which page and field                |
| `src/sanity/guides/outside.ts`                             | site   | Names in guides that belong to another website or app. Leave it out if there are none       |
| `src/sanity/guides/glossary.ts`                            | site   | The site's own words for the glossary, and shared ones it leaves out (below)                |
| `src/lib/studio-glossary.ts`                               | shared | The words every Studio shares                                                               |
| `src/lib/guide-glossary.ts` and its test                   | shared | Finding the words in a guide, joining the two lists, and the check on them                  |
| `src/sanity/guides/shots.ts`                               | site   | The pictures, by key                                                                        |
| `src/sanity/studio-tours.ts`                               | site   | "Show me around" and "What's new" (`docs/agent/studio-kit.md`, "Spotlight tours")           |
| `src/sanity/kit.config.ts` `guide`                         | site   | Hands all of it to the kit: `guides`, `categories`, `start`, `view`, `forType`, `forField`  |
| `src/sanity/guides/phoneGuides.ts`                         | shared | Three guides that are the same everywhere: the Studio on a phone, a photo, earlier versions |
| `src/lib/guide-wiki.ts`                                    | shared | The block format, search, contents, reading time. No React                                  |
| `src/sanity/kit/guide/`, `src/sanity/kit/GuideTool.tsx`    | shared | The screens                                                                                 |
| `src/lib/studio-words.ts`, `src/lib/guide-wording.test.ts` | shared | The check that a guide names only what this Studio has                                      |
| `src/lib/studio-guides.test.ts`                            | shared | Slugs, sections, links, headings                                                            |

## A guide

```ts
{
  slug: 'add-a-page',            // its address; never change it once people use it
  category: 'Pages and words',   // one of GUIDE_CATEGORIES
  title: 'Add a new page',       // the job, starting with a verb
  icon: 'add',                   // a name, never an emoji
  lead: 'Start from a layout that is already filled in, then make it yours.',
  diy: 'self',                   // 'self', 'mixed' or 'ask' (your web designer does it)
  checked: '2026-12-19',         // the day somebody last followed it, shown under the title
  // All optional:
  group: 'Pictures',             // a second level inside the section, for a long section
  was: ['new-page'],             // old addresses, or guides joined into this one: they open it
  takes: 'About 15 minutes',     // shown under the title, as is `cost: 'Free'`
  ready: ['The words'],          // a "Have ready" list with boxes to tick
  body: [ /* blocks */ ],
}
```

| Block                                      | Use it for                                                                                                    |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `{ kind: 'h', text }`                      | A heading. It gets a link of its own and a line in "On this page"                                             |
| `{ kind: 'p', text }`                      | A short paragraph                                                                                             |
| `{ kind: 'steps', items }`                 | Numbered steps. A step can be `{ text, see }`: `see` draws "You will see ..." under it                        |
| `{ kind: 'bullets', items }`               | A list where order does not matter                                                                            |
| `{ kind: 'checklist', items }`             | Boxes to tick. The ticks stay in that person's browser                                                        |
| `{ kind: 'path', items, link }`            | Where the job is, with "Take me there". `link` is a StudioTarget or `{ url }` for a website                   |
| `{ kind: 'callout', tone?, title?, text }` | One thing worth stopping for. Tones: `positive`, `caution`, `tip`, `primary`, `critical`, `why`               |
| `{ kind: 'fold', title, body, fix? }`      | Detail most people can skip. `fix: true` also lists it under "Something's wrong?", so title it as the problem |
| `{ kind: 'table', head, rows }`            | Two or three columns. The first cell names the row                                                            |
| `{ kind: 'copy', text, label? }`           | Words to use as they are, with a Copy button                                                                  |
| `{ kind: 'shot', key }`                    | A picture from `shots.ts`                                                                                     |
| `{ kind: 'seealso', items }`               | Related guides, by slug. Always drawn at the foot                                                             |

Inside any text: `` `Publish` `` for something you click or see, `**bold**` for emphasis and for anything typed,
`[the words](guide:slug)` or `[the words](guide:slug#Heading)` for another guide, `[the words](https://...)` for a website.

The older blocks (`quote`, titles in `seealso`, `across` on steps, a `video` block) still load. A `video` block draws
nothing. Guides kept as Sanity documents (`studioGuide`) draw as before.

`kit.config.ts` `guide.start` is the short list under "Start here" on the first page. Left out, it is the first four.

## How to write one

Write for somebody who opens the Studio once a month.

- One job per page. If it needs two sets of steps for two jobs, it is two pages or two headings.
- The answer first. Background goes in a fold-out or goes away.
- Say what to click, then what they will see.
- Use the Studio's own words, exactly, in backticks. Open the screen or the code and read them. Do not write from memory.
- Use the site's own nouns: "race", "sermon", "course", not "document".
- Keep each step to one action. Give one warning where it matters, not three.
- Use a picture only when words are not enough. It has to be taken again whenever the screen changes.
- No em-dashes, no hype, no prices, no private names or numbers.

Follow the page from top to bottom in the Studio (or on the test bench), then set `checked` to that day.

A StudioTarget can open a list (`{ pane: 'pages' }`), a document (`{ doc, type }`), one field (`{ doc, field }`), a new item
(`{ create: 'page' }`) or a tool (`{ tool: 'quick-update' }`). "Who to ask" at the foot comes from `helper` in
`kit.config.ts`.

## The glossary

A word an editor may not know has dots under it the first time a guide uses it. Resting the mouse on it, reaching it with
Tab or tapping it opens a card with the meaning. "More" goes to the guide about it, "Glossary" to its entry. The whole list
is at `/studio/site-guide/glossary`, and each word at `/studio/site-guide/glossary/<word>`. Search finds words too, and a
printed guide ends with the meanings of its words.

Nobody marks a word by hand. It is found when the page is drawn, in paragraphs, steps, lists, callouts, table cells and
fold-outs: whole words, any case, plurals, longest phrase first. Headings, links, names in backticks, words to copy, quotes
and boxes to tick are left alone (and a word first met inside a fold-out is marked again on the page after it), so write a button's name in backticks and it is never marked.

```ts
// src/sanity/guides/glossary.ts
export const GLOSSARY: GlossaryEntry[] = [
  {
    word: 'Track', // as it reads in a sentence, with a capital
    means: 'A group of courses people take together, with one price.',
    // All optional:
    more: 'A course can be in more than one track.', // on the glossary page only
    also: ['learning track'], // other ways people write it
    guide: 'tracks', // the guide about it: 'slug' or 'slug#Heading'
    mark: false, // in the glossary, but never underlined
  },
];
export const GLOSSARY_LEAVE_OUT: string[] = []; // shared words this Studio has no use for
```

An entry with the same `word` as a shared one replaces only what it gives: `{ word: 'Hero', means: '...' }` keeps the
shared word's guide, and `{ word: 'Hero', guide: 'home-page' }` keeps its meaning. A shared word whose guide this site does not have simply has no link.

Writing a good entry:

- **Only words an editor meets here** and may not know: "track", "season", "synced section". 15 to 40 in all, shared ones
  included. It is not a dictionary.
- **Say what it is in one or two plain sentences,** under 220 characters. Start with the answer: "A version only people
  signed in here can see."
- **Use no word in it that needs its own entry,** unless that word is in the list too.
- **Say it the way this site's people would,** and reword a shared one that does not fit.
- **An everyday word gets `mark: false`,** or a guide is full of dots: "look", "link", "page".
- **Plain text only:** no backticks, bold or links. The `guide` is the link.

`guide-glossary.test.ts` fails on a repeated word (other spellings count), an empty or long meaning, a link to a guide or
heading that is gone, and a left-out word that is not a shared one. A guide may not use the slug `glossary`: move its words
into this file. A guide can link to a word: `[a slug](guide:glossary#Slug)`.

In the panel beside a form the glossary opens in a new tab, so nobody loses their place.

## The check on names

`guide-wording.test.ts` takes every name in backticks, and every stop of a `path`, and looks for it in this Studio.
`studio-words.ts` finds the names by walking the code from `sanity.config.ts`: every label, title and button in the files it
reaches, the schema's fields and choices, Sanity's own English, and templates such as "Updating the website, about 3
minutes". Names the interface replaced (Sanity's "Presentation", "+ Add item") do not count.

When it fails, it prints the guide and the name. Fix the guide. If the name is on a phone, in a browser or on another
website, add it to `src/sanity/guides/outside.ts` under where it is found.

What it cannot tell: whether a button is on the screen the guide says, or whether the steps are in the right order. That is
what following the page is for.

## The screens

- **First page:** search, "Start here", every section with its pages, "Something's wrong?" (every `fix` fold-out), tours,
  and who to ask.
- **A page, wide:** contents at the left (it can be hidden, and that is remembered), one reading column, "On this page" at the
  right, marking the part you are reading.
- **A page, narrow or a phone:** one column, with a slim bar that holds the way back, Contents and Search.
- **Search:** every word of every guide, with the line that matched. Press `/` on a page. Up and Down move, Enter opens. The
  Studio's own search box (Ctrl K) finds guides too.
- **Print:** one guide, without the menus, with the fold-outs open.
- **Glossary:** A to Z with "Find a word", from the first page and the foot of the contents.
- **Addresses:** `/studio/site-guide/<slug>` and `/studio/site-guide/<slug>/<heading>`.
- **Help for this page** and a field's **How to** open the same pages in a panel beside the form.

Colors, type and icons come from the site's Studio look. Nothing here is set per site in CSS.

To look at it without signing in: `node tools/studio-bench/shoot.mjs --hold`, then
`/kit-harness/guide/?view=wiki&g=<slug>` (add `&scheme=dark`), or `/kit-harness/studio/site-guide/` for the real Studio.

## Move a site to it (card 242)

The site needs the Studio interface (card 241) first.

1. From an up-to-date starter: `node tools/studio-interface/copy.mjs <site folder> --apply`. It copies every shared file,
   removes the shared files that were retired, and ends with a list marked "yours".
2. Do the "yours" list:
   - delete `src/sanity/guides/videos.ts`, `public/guide-videos/` and `tools/tutorial-videos/`, and the `work/` and `chk/`
     lines for that folder in `.gitignore`;
   - in `src/sanity/guides/content.ts`, set `export type GuideBlock = KitGuideBlock;` (from `../kit/guide/GuidePage`), give
     `Guide` the optional fields above (`checked`, `group`, `was`, `takes`, `cost`, `ready`), and take out `video`;
   - in its own `GuideView.tsx`, look a guide up with `findGuide(guides, slug)` (`src/lib/studio-look.ts`), so old
     addresses open there too;
   - with no `postPhoto` in `kit.config.ts`, or no nightly backups, leave that shared guide out:
     `phoneGuides(SITE.contactName, ['post-a-photo'])`;
   - in `studioInterface.config.ts`, set `preview: { menu: 'switch' }` if the site's Header reads a page's "Show in the top
     menu" switch. Left out, "Add to menu" writes to the menu in Site settings;
   - in `kit.config.ts`, add `guide.start` and correct `tourSteps` if it has them;
   - in `studio-tours.ts`, drop stops that point at `guide-videos` or `home-videos`, and any words about clips;
   - in `studioInterface.config.ts`, take `'videos'` out of `home.cards`.
3. Rewrite the guides. `guide-wording.test.ts` lists every name that is wrong; the starter's `content.ts` is a worked
   example for the jobs every site shares. Retake or remove pictures of the old Studio.
4. Run the unit tests, `npm run check`, and look at the guide on the bench.

The command also writes an empty `src/sanity/guides/glossary.ts` where there is none (card 243). A site that copied card
242 before the glossary runs the command once more and fills that file in; nothing else changes.

A site with its own `GuideView.tsx` keeps it. `GuidePage` takes the props it always took; `categories` and `helperHref` are
new and optional.
