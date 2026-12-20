<!-- PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file -->

# The Studio interface

Added 2026-12-19 (PORTS.md card 241). The frame around the Studio: a menu down the side with every list in it, a top
bar with search, New, notices and the account, Home, content tables, a wide editor with cards and a "Ready to publish"
list, the section windows, and an outline of the page beside the Live preview. First built for one client's site, then
made general here: nothing in it names a site, a trade or a color.

It sits on top of the Studio kit (`docs/agent/studio-kit.md`); it does not replace it. The kit still owns the tools, the
staff view, Checkup, the guide, the tours, Trash and the weekly jobs.

## The two halves

| Half       | Where                                               | Who edits it                                          |
| ---------- | --------------------------------------------------- | ----------------------------------------------------- |
| Shared     | `src/sanity/interface/`, the `src/lib/` files below | The starter only. Every file is PORTABLE              |
| Site's own | `src/sanity/studioInterface.config.ts`              | The site. One file, every key optional, `{}` is valid |

With an empty config the menu comes from the tools and the desk (`structure.ts`), the tables, the editor cards and
"Ready to publish" from the schema, and the colors, type and corners from `brand/brand.config.json`.

Two sites should not look alike, so the config changes structure as well as color: three menu treatments
with their own markers and density, and five Homes, below.

## Put it in a site

1. **Copy the shared files.** From an up-to-date starter checkout:

   ```
   node tools/studio-interface/copy.mjs <site folder>            # says what it would do
   node tools/studio-interface/copy.mjs <site folder> --apply
   ```

   It copies `src/sanity/interface/**`, 23 libraries in `src/lib/` with their tests (`editor-layout`,
   `preview-outline`, `section-editor`, `section-hidden`, `section-picker`, `studio-bulk`, `studio-collections`,
   `studio-desk-nav`, `studio-editor-polish`, `studio-interface`, `studio-interface-palette`, `studio-launch`,
   `studio-motion`, `studio-needs`, `studio-notifications`, `studio-palette`, `studio-phone-preview`, `studio-places`, `studio-ready`,
   `studio-shortcuts`, `studio-stale`, `studio-status`, `studio-time-groups`), two tests with no library
   (`studio-css-nested-has`, `studio-tour-anchors`), `tools/studio-bench/{server,shoot,docs}.mjs` and this guide. Then it
   names any file or package the site lacks. Since card 242 it also copies the Site Guide (`src/sanity/kit/guide/` and the
   kit files it touches), removes the shared files that card retired, and lists what is left for the site to change
   (`docs/agent/studio-guides.md`, "Move a site to it").

2. **If it says `src/sanity/pageBuilderConfig.ts` is missing** (a site with no page builder), write one with
   `export const SECTION_HOST_TYPES: Readonly<Record<string, string>> = {};`.

3. **Write `src/sanity/studioInterface.config.ts`.** Start from `{ timeZone: site.timeZone }`, look at it, then choose.

4. **Wire `sanity.config.ts`** (the starter's is the worked example). `SINGLETON_TYPES` has to be declared above the
   call:

   ```ts
   import { studioInterface } from './src/sanity/interface';
   import { studioInterfaceConfig } from './src/sanity/studioInterface.config';
   import { kitConfig as siteKit } from './src/sanity/kit.config';

   const studio = studioInterface(studioInterfaceConfig, {
     kit: siteKit,
     desk: deskStructure,
     theme: buildStudioTheme(STUDIO_FONTS), // whatever the site passed to `theme` before
     singletons: SINGLETON_TYPES,
     navbar: StudioWordmarkNavbar, // the bar to go back to when the interface is off
     navigator: PreviewNavigator, // likewise, the Live preview's page list
     // Only where the site has src/sanity/components/pageActions.tsx:
     archive: { from: archivePageAction, to: archivePageActionWithPublish },
   });
   const kitConfig = studio.kit;
   ```

   | In `defineConfig`                            | Becomes                                                                            |
   | -------------------------------------------- | ---------------------------------------------------------------------------------- |
   | `theme`                                      | `studio.theme`                                                                     |
   | `i18n.bundles`                               | the site's, then `...studio.bundles`                                               |
   | `studio.components.navbar`                   | `studio.navbar`                                                                    |
   | `structureTool({ structure })`               | `studio.structure`                                                                 |
   | plugins, right after `structureTool`         | `...studio.editorPlugins` (before `presentationTool`)                              |
   | `presentationTool({ components })`           | `studio.preview`                                                                   |
   | plugins, right before `ncsStudioKit`         | `...studio.beforeKit`                                                              |
   | plugins, the very last                       | `...studio.last`                                                                   |
   | `schema.types`                               | wrap the site's list: `withBrandPreviews(studio.types(withEditorTypography(...)))` |
   | `document.inspectors`                        | `(prev) => studio.inspectors(prev)`                                                |
   | `document.actions`, its final `return [...]` | `return studio.actions([...])`                                                     |
   | `releases`, `scheduledDrafts`, `tasks`       | `{ enabled: false }`                                                               |
   | `document.comments`                          | `{ enabled: false }`                                                               |

   Keep `ncsStudioKit(kitConfig)` written literally: a unit test looks for it. The kit still comes after every plugin
   that adds a tool; only `brandIcons()` and `studio.last` (and `ncsPeopleTool`, as before) follow it.

5. **Fix the tours.** The tabs across the top are gone, so `tool:structure` in `src/sanity/studio-tours.ts` becomes
   `tool-structure`, and so on. `studio-tour-anchors.test.ts` lists every one to change. Words that say "in the top bar"
   become "in the side menu".

6. **Add `.studio-shots/` to `.gitignore`,** write `tools/studio-bench/screens.json` with a table and a document of the
   site's own, and look (next section).

7. Run `npm run check`, `npm run format:check`, `npm run test:unit`, the build and `npm run sync-check`.

### What sites differ in

- **No `pageActions.tsx`:** leave `archive` out. The Archived tab appears only for types with an `archived` field.
- **The site's own editor actions, theme or navbar:** pass them in as the parts; they keep working, and they are what
  comes back when the interface is off.
- **The site's own tools:** they appear under "More" until `menu.groups` names them.
- **A desk list that is already a table of its own** (the bulk-edit "as a table" list, card 117) stays in the menu beside
  the new table. Both work; a site may drop the old one from its `structure.ts`.

## Look at it

`tools/studio-bench/shoot.mjs` runs the real `sanity.config.ts` signed in as a pretend administrator, answers every
Sanity request from this computer (the site's `ci/sanity-snapshot.ndjson.gz`, or sample documents) and writes nothing
anywhere.

```
node tools/studio-bench/shoot.mjs                                        # all screens, 320 375 1280 1440, light and dark
node tools/studio-bench/shoot.mjs --only home,table --widths 1280 --schemes light
node tools/studio-bench/shoot.mjs --looks quiet,ledger,poster --only home
node tools/studio-bench/shoot.mjs --serve                                # leave it open to click around
```

Pictures land in `.studio-shots/`. It exits 1 when a screen scrolls sideways, throws, or never draws. It uses port 4587
and refuses to start if something else has it (`--port` picks another).

Two things it cannot show: the Live preview's page (it needs a real sign-in token) and Vision (it fails on the pretend
client, with the interface off too). Check those signed in on the live Studio.

On localhost only, `?studio-look=` tries a look without an edit: `quiet`, `ledger`, `poster`, `off` (the interface
switched off) or `stock-editor` (only the editor switched off).

## The config

The types, with a comment on every key, are in `src/lib/studio-interface.ts`. The ones that matter most:

### Switches

| Key                            | Does                                                                              |
| ------------------------------ | --------------------------------------------------------------------------------- |
| `enabled: false`               | Sanity's own frame and the kit's own Home come back. Nothing else needs to change |
| `editor.enabled: false`        | Sanity's plain editor comes back; the menu, Home and the tables stay              |
| `editor.sections: false`       | Only the section windows go                                                       |
| `editor.plain: ['type']`       | One type keeps Sanity's plain form                                                |
| `content.plainLists: ['type']` | One type keeps Sanity's plain list                                                |
| `pictures: false`              | No small pictures of website pages anywhere (see "Page pictures"); the rest stays |

### The menu

| Key                       | Values                                                                                                           |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `treatment`               | `dark` (the brand's deep color), `light` (paper), `accent` (the brand color)                                     |
| `marker`                  | `bar`, `fill` or `outline`: how the open screen is marked                                                        |
| `headings`, `density`     | `caps`, `plain` or `none`; `roomy` or `compact`                                                                  |
| `width`, `startCollapsed` | 200 to 320 pixels; start as icons only                                                                           |
| `groups`, `foot`          | `[{ title: 'Work', tools: ['structure', 'presentation'] }]`, then the tool names pinned at the bottom            |
| `showIcons`, `brand`      | `false` for words only; a component of the site's own in place of the mark and name. It may paint its own ground |
| `hidden`                  | Tools the menu and search never list. They still open from a link                                                |
| `lists`, `listItems`      | `open`, `always` or `group`; which lists, by desk id, in order, with the site's own names                        |
| `icons`, `hints`          | Per tool name                                                                                                    |
| `lead`, `name`, `mark`    | The words and mark at the top; `markShape` is `round`, `square` or `plain`                                       |
| `recent`                  | How many recently edited documents to list; 0 for none                                                           |
| `card`                    | A component of the site's own at the bottom: opening hours, a next event                                         |

A tool in no group is never lost: it shows under "More". A tool someone's role does not have is skipped.

**Rows that are not tools.** A group can mix tool names with links to a list, a document, one field of a document or
something new, in any order:

```ts
groups: [
  { title: '', tools: ['home'] },
  {
    title: 'The work',
    tools: [
      { title: 'Stories', to: { pane: 'journal' } }, // a folder opens on its main list
      { title: 'Reviews', to: { pane: 'content;testimonial' } },
      { title: 'Front page photos', to: { doc: 'homePage', field: 'gallery' } },
      'media',
    ],
  },
],
hidden: ['structure', 'vision', 'schedules', 'releases'], // Content itself, once every list has a row
```

`fold: 'closed'` (or `'open'`) on a group lets its heading open and close it; a dot shows when something inside is
waiting, and the group with the open screen stays open. `menu.texture` is a faint CSS background behind the menu.

A list keeps its counts and is not repeated under Content. The desk ids are the ones in the Studio's address bar. Give
`hidden` in full: it replaces the default (`schedules`, `releases`).

### Home

`home.arrangement` is the biggest choice: `columns` (a greeting band, then three columns), `focus` (one calm narrow
column), `board` (greeting beside the actions, then an even grid), `split` (a wide column and a slim one) or `kit` (the
Studio kit's own Home, unchanged).

`home.cards` is an array of columns, each an array of card names or components of the site's own: `website`, `needs`, `recent`, `visitors`,
`checklist`, and the kit's `week`, `newsletter`, `pages`, `rail` (the site's `homeRail` cards). Leave it out for
the arrangement's own order. A card with nothing to say does not draw. Also `actions` (default: the kit's
`quickActions`), `line` (a sentence under the greeting), `art`, `greeting` (`band`, `plain`, `filled`), `checklist` (a
setup list with steps that tick themselves from a query), `thumbnail: false` (no live picture of the website) and `extra` (the site's own
components, after the last card).

### Colors and type

`colors.light` and `colors.dark` take any of `ground`, `card`, `ink`, `muted`, `rule`, `soft`, `tint`, `accent`,
`accentDark`, `onAccent`, `link`, `ring`, `rail`, `railInk`, `railMark`, `railEdge`. Each is checked for contrast and
nudged if it cannot be read. `colors.tones` sets the status pills (`ok`, `warn`, `alert`, `info`, `quiet`, `draft`, each `{ fg, bg, bd }`). `type` takes `display`, `body`, `headingWeight`, `corners` (pixels), `buttonCorners` (999 for round buttons), `pictureCorners` (pictures of pages; 6 or less by default, whatever the buttons are) and `scale` (1.1 makes every
field, label, list and menu row a tenth larger).

Field labels and help text follow all of this too. Sanity draws them with a second copy of its UI package that ignores
the theme, so `src/lib/studio-field-text.ts` sets that copy's variables (`--sui-*`). Its test reads the installed
stylesheet and fails if a Sanity upgrade renames one.

### Content and the editor

- `content.newItems`: what the New menu makes, in order: `{ type: 'page' }`, or `{ title: 'A quick change', to: { tool:
'quick-update' } }` for a row that opens something else. Default: the types with a table.
- Templates: a type with more than one starting point (`schema.templates`, trimmed by `document.newDocumentOptions`) asks
  "start from" in a window, from New, a table, the overview, Home and the palette alike. `{ create, template }` skips it.
- `content.hiddenTypes`: types kept out of the overview, counts, search, New, Recently edited and Needs you. (Checkup has
  its own list, `checkup.ignoreTypes` in `kit.config.ts`.)
- `content.names`: where a type keeps its name when it is not a usual field, in GROQ: `{ photo: 'image.alt' }`. Give the
  table the same one in `collections.photo.groq.title`.
- `content.collections.<type>`: a table's `title`, `newLabel`, `noun`, `one`, `explain`, `emptyLead`, date and extra
  columns, sort, `tabs`, and the GROQ pieces behind them.
- A table's `tabs` can hold the site's own: `['all', { key: 'sold', label: 'Sold', filter: 'sold == true' }]`. `filter` on
  the table itself leaves documents out of it altogether.
- `view: { label: 'Photos', component: PhotoGrid, first: true }`: a second way to see the list, drawn by the site. It is
  handed the rows on screen (`rows`, with `thumb`, `title`, `state`) and `renderLink(row, children, className)`, which
  opens one. Type it with `CollectionViewProps`. Ticks and bulk actions stay in the list.
  `renderLink` returns a span with your class and the link inside it, so a layer that makes the whole tile clickable goes
  on `.your-class a::after`. On `.your-class::after` it covers the link and nothing opens with a mouse.
- `readOnly: true`: a list an import writes. No New, no ticks, nothing to publish or bin from the list.
- **Order.** A type with an `orderRank` field starts in that order; `groq.rank` names any other. A table cannot be dragged:
  a drag list (`orderableDocumentListDeskItem`) stays a drag list, in the menu and in the row of links over its folder.
- **Very long lists** (thousands of rows): a table reads every row, so put the type in `content.plainLists` and Sanity's own
  list, which loads as you scroll, stays.
- `content.homes`, `content.overview`, `content.icons`.
- `editor.layouts.<type>.cards`: which fields sit in the `status`, `web`, `image` and `organize` cards. A field in none of
  them stays in the main column, so a new field is never lost.
- `ready.rules.<type>`: `[{ field: 'excerpt', kind: 'google', what: 'the summary', fallback: 'body' }]`; `ready.skip`.
  These advise. They never block Publish. `ready.placeholder` is a pattern for a site's own
  leftover words. `editor.takeOff: false` drops the "Take off the website" action.
- `sections.words`, `sections.suggested`, `sections.tabs`, `sections.picture`, `sections.drawings`: the "Add a section"
  window and the section editor.
- `stale`: what "Needs you" calls out of date. `bell.sources`: the site's own notices. `emptyArt`: drawings for empty
  lists, by icon meaning. `largeArt`: the site's large drawings ("Large drawings", below). `preview.pages`: the fixed pages in the Live preview's list. `preview.menu`: how
  "Add to menu" in that list works, `'list'` (an entry in Site settings' `navItems`, the default), `'switch'` (the page's own
  `addToMainNav`, only where the Header reads it) or `false`; `preview.menuMax`: how many items fit, 6 unless said. Both write
  drafts (`src/lib/preview-menu.ts`). `timeZone`.

### Large drawings

A site can have a small set of large drawings, one object each (card 249). Without one, every screen is as it was.

| Moment  | Where it shows                                                         | Cut                                  |
| ------- | ---------------------------------------------------------------------- | ------------------------------------ |
| `home`  | beside Home's greeting                                                 | large; the 48px cut on a narrow pane |
| `rest`  | the Checkup with nothing to fix                                        | large                                |
|         | "Nothing needs you right now" on Home, the bell when you are caught up | 48px                                 |
| `empty` | a list or table with nothing in it, the empty Trash                    | large                                |
|         | "Nothing edited yet" on Home                                           | 48px                                 |
| `first` | the welcome window                                                     | large                                |
|         | the setup checklist, until every step is done                          | 48px                                 |
| `done`  | Quick update's and Post a photo's finished screen                      | large                                |

To add a set:

1. Put four files for each object in `public/studio-art/large/`: `<object>-light.svg`, `<object>-dark.svg`,
   `<object>-light-small.svg`, `<object>-dark-small.svg`. The small cut is drawn for 48px. Keep each under 16 KB.
   `src/lib/studio-large-art.test.ts` checks the four are there, their size, and that they are plain pictures.
2. In `studioInterface.config.ts`:

```ts
import { largeArtFrom } from '../lib/studio-large-art';

// Every moment, and the type whose empty list has a drawing of its own (events-light.svg ...).
largeArt: largeArtFrom('/studio-art/large', undefined, { event: 'events' }),
// Only some: largeArtFrom('/studio-art/large', ['home', 'rest'])
```

- An object that is not one of the five moments shows only if `lists` names it: a set with an `edit` drawing (the thing
  the staff edit most) needs `{ <that document type>: 'edit' }`, or it never appears.
- `home.art` (a site's own band picture) wins over `largeArt.home`. Take it out to show the drawing.
- A `filled` greeting is dark in light mode too, so it takes the dark file.
- `largeArt` wins over `emptyArt` where both have something to show.
- A site without this interface calls `setLargeArt(largeArtFrom(...))` in `sanity.config.ts`. It gets every row above that
  the kit draws; its own Home places `<LargeArt moment="home" />` (`src/sanity/LargeArt.tsx`) itself.
- One large drawing to a screen. Never in a menu, a row or a button, or beside an error, and always with its title in words.

### Limits on a page's sections

The interface puts its own input on every page-builder list, in place of the one in the schema. An input of the site's own
that hid some sections therefore stops hiding them, and nothing warns you. Look for one before installing:
`components: { input: ... }` on the page-builder field.

Say the limit in the config. It cuts what can be added; sections already on a page stay and stay editable:

```ts
sections: {
  allow: ({ type, slug, list, present }) =>
    slug === 'sessions' ? ['heroSection', 'sessionListSection', 'faqSection'] : undefined, // undefined: all of them
  lists: ['pageBuilder'], // only for lists whose blocks are not named "...Section"
},
```

A list counts as a page's sections when it takes a `...Section` type, when it has the same field name as one that does, or
when `lists` names it. Every block in one gets the section editor's tabs.

For rules `allow` cannot say, keep them in a file of the site's own and wrap the shared types from the outside:
`types: withSiteRules(studio.types(schemaTypes))`. **The site's rules go on last**: put inside `studio.types(...)` they are
replaced. The site's input renders the shared `PageBuilderInput`
(`src/sanity/interface/sectionPicker/PageBuilderInput.tsx`) with a `schemaType` whose `of` is narrowed. Keep the types already
on the page in that `of`, or their rows cannot be drawn. Copy the list options from `withSectionLists.ts` too:
`disableActions` must not hold `'add'` or `'copy'`, or editors lose Copy and Paste.

Copy on a section's "..." menu and Paste on the list's own "..." menu carry a section from one page to another. The paste is
Sanity's own (new keys, references checked). It follows `allow` and the list's maximum: a section the page is not offered is
refused with a message and nothing changes (`usePasteLimits.ts`). With the keyboard, Tab to either menu and press Enter;
Ctrl+V straight onto a list does nothing, because Sanity keeps that for files.

A list with a maximum in its schema (`rule.max(12)`) stops offering "Add a section" when it is full and says why. A saved
section with more sections than there is room for cannot go in as a copy. The outline beside the live preview keeps the same
limits.

A row is called by its heading. A block with no `heading`, `title` or `headline` field is called what its schema `preview`
calls it.

### Starting points

`src/sanity/interface/looks.ts` has four: `classic` (the default), `quiet`, `ledger`, `poster`. They carry no colors.

```ts
export const studioInterfaceConfig = mergeInterface(LOOKS.ledger, {
  timeZone: site.timeZone,
  menu: { width: 240, groups: [{ title: 'Work', tools: ['home', 'structure', 'presentation'] }] },
});
```

## Keeps your place and shows your pages (card 244)

- **A menu link resumes.** Sanity 7 keeps the last three tools open in the background. From another tool, a menu link
  goes back to the address you last had in that tool (`usePlaces()` and `useResumeLink()` in `ui/screenMotion.tsx`,
  rules in `src/lib/studio-motion.ts`, tested); pressed again inside the tool it opens the tool's front page. Memory only,
  for this visit. The phone drawer always opens the front page.
- **Screens move.** `<ScreenMotion>` (wrapped round the shell) presses a plain click on any link that stays in the Studio
  again inside a browser View Transition: the screen fades and lifts while the menu and bar stay still. Words marked
  `data-morph` (a table row's title) grow into the top bar's title (`data-morph-doc`). `withMotion(go)` does the same for
  code that navigates (the command palette). Opacity and transform only, off under reduced motion and in browsers
  without View Transitions. React's own `<ViewTransition>` cannot do this: Sanity's router updates synchronously.
- **One title, one Publish.** While a page's own `h1` says the same words as the top bar and is on screen, the bar shows
  only the date or the way back; scroll the heading away and the name comes into the bar. The editor's bar no longer
  repeats the title, Sanity's Published/Draft chips are hidden (the status pill says it), and the footer's Publish is
  hidden on a wide screen (the bar's button presses it). On a phone the footer's Publish stays and the bar's is not drawn.
  The bar's title block has a fixed width, so the search box no longer moves between screens. The menu no longer scrolls
  sideways.
- **One button look** (`shell/oneLook.css.ts`): the kit's dark pills and Content's New buttons take Home's hairline style,
  with the accent for the one strong action. Laid over the kit because the kit's files are shared.
- **The publish card** (`shell/PublishMoment.tsx`, fed by `publishNote`, `subscribePublish` and `dismissPublishNote` in
  `editor/publishWatch.tsx`). Three labelled steps, Saved, Building, Live, fill in with the site's accent. It folds to one
  line after 6 seconds while the site builds, opens again when the new build is up with a picture of the page and "See it",
  and leaves after a minute. With no shell on screen the old toast is drawn instead.
- **Page pictures in the Pages table.** Every table whose documents have their own page on the website (the type has a
  `slug` and `pathForDoc` gives it an address, so `def.addressPrefix` is set) shows a small picture of each row that is
  live or has unpublished changes, with a bigger one on hover (`collections/RowPicture.tsx`). Tables narrower than
  700px (the phone card layout) skip them. A table whose rows have their own photo shows only that photo; `pagePicture:
true` or `false` on the table in `studioInterface.config.ts` decides it by hand.
- **The command palette** has a preview pane from 860px: a picture of the highlighted page, or its icon, with Open and
  Copy link. Shift and Enter copies the link from the keyboard. With a document open, "Open now" leads the list: Publish
  (only when Sanity's own Publish can be pressed; it presses that button, so every check still runs), Copy its link and
  See it on the website.

### Page pictures: what a site needs

A picture is the live page in a small same-origin frame with scripts off (`sandbox="allow-same-origin"`), so it is never
out of date, never counts as a visit and needs no screenshot service. The site has to let its own pages be framed:

- `public/_headers` keeps `Content-Security-Policy: frame-ancestors 'self'` on `/*` (the starter has it; it also serves
  the embedded Studio). `frame-ancestors 'none'` or `X-Frame-Options: DENY` leaves every
  picture blank.
- The Studio has to be on the same origin as the website (the embedded Studio at `/studio`). A hosted Studio cannot show them.
- A site that cannot do that sets `pictures: false` in `studioInterface.config.ts`. The table has no picture column, the
  palette's preview shows the page's icon and the publish card shows only "See it".

On the bench (`tools/studio-bench`) Sanity is answered from this computer and the site itself is not served, so a
picture there is a blank frame: look at them signed in, under `npm run preview` or on the live site.

## Where everything went

Nothing the kit or Sanity offered was taken away.

| Before                                                                            | Now                                                                                             |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Tool tabs across the top                                                          | The side menu; on a phone, the menu button                                                      |
| Sanity's search                                                                   | Search in the top bar, or Ctrl K (Command K): pages, lists, tools and actions together          |
| Sanity's "+" menu                                                                 | New, in the top bar                                                                             |
| Sanity's account menu                                                             | The account button: sign out, appearance (device, light, dark), Manage project (administrators) |
| The kit's status line, "your change is live"                                      | Beside the account button, and as a notice after Publish                                        |
| The kit's Home cards                                                              | Home, as cards the site can order. `arrangement: 'kit'` keeps the old page                      |
| Publish and Discard on Home's draft rows                                          | The row opens the document; both are in its bar. (Still on the row with `'kit'`)                |
| The desk's lists                                                                  | Under Content in the menu, and Content's overview; lists open as tables                         |
| Site Guide, Checkup, Quick update, Media, People, Messages, RSVPs, Report, Vision | The menu, unchanged inside; the staff view still hides what it hid                              |
| Help for this page, Earlier versions                                              | The same panels, from the editor's bar                                                          |
| Document actions and badges                                                       | All of them: Publish in the bar, the rest in its menu; the status is a pill in the bar          |
| Edit as a list, undo and redo, Check this page, QR code                           | The bar's menu                                                                                  |
| Live preview's page list                                                          | The same list, with an outline of the open page's sections under it                             |
| The first-run tour and What's new                                                 | Unchanged; anchors renamed (above)                                                              |

New with it: bulk actions on tables, "Take off the website", Move to trash from the editor, keyboard shortcuts (press
`?`), the bell, and "Ready to publish".

**Tour anchors.** `tool-<name>`; `shell-rail`, `shell-search`, `shell-new`, `shell-bell`, `shell-account`,
`shell-collapse`; `table-tabs`, `table-search`, `table-new`, `table-rows`, `table-tick`, `table-nav`; `editor-bar`,
`editor-back`, `editor-header`, `editor-status`, `editor-publish`, `editor-history`; `page-sections`,
`page-add-section`, `section-row`, `section-move`, `section-tabs`; `preview-page`, `preview-outline`, `preview-size`,
`preview-tabs`, `preview-add`, `preview-edit`, `preview-open`, `preview-more`; and the kit's `home-*`.

## When a Sanity update breaks it

Every name taken from Sanity's private entries is imported in one file, `src/sanity/interface/internals.ts`, and a unit
test keeps it that way. After an upgrade:

1. `npm run check`. A name that moved is an error in that file.
2. Run the bench: a name that still exists but behaves differently shows up as an error or an empty screen.
3. Cannot mend it now? Set `editor: { enabled: false }`, which removes the part that leans on them hardest. If the frame is
   broken too, `enabled: false`. If the import itself has gone, delete that line and everything that then fails to compile
   is in `src/sanity/interface/`.
4. Mend it in the starter and sync it out.

## Left out on purpose

Features of the first site that belong to its trade, or that need a service behind them, are not here: staff accounts,
a shared calendar, contacts and an inbox, requests, rotas. A site adds such a thing as an ordinary Studio plugin; the menu
places it, `bell.sources` lets it speak up, and `home.extra` and `menu.card` give it a place on Home and in the menu.

Hiding one section of a page from the Studio is supported by the code (`section-hidden.ts`) but waits for a `hidden`
field on the section types; until a site adds one, the control does not show.
