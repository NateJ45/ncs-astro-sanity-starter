// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// The words every Studio in the family shares (PORTS.md card 243)
// =============================================================================
// Only words an editor meets in the Studio or the guides, and only what is true in every
// Studio. A site adds, rewords or leaves out words in src/sanity/guides/glossary.ts, never
// here. A `guide` a site does not have is dropped, so a shared word can name the usual one.
// How to write an entry: docs/agent/studio-guides.md, "The glossary".
// =============================================================================

import type { GlossaryEntry } from './guide-glossary.ts';

export const STUDIO_GLOSSARY: GlossaryEntry[] = [
  {
    word: 'Alt text',
    means:
      'A short description of a picture, for people who cannot see it. Screen readers say it aloud, and search engines read it.',
    more: 'Say what matters in the picture, in a few words. There is no need to start with "Picture of".',
    also: ['alternative text', 'image description'],
    guide: 'images-and-alt',
  },
  {
    word: 'Archive',
    means: 'To put something away without deleting it. It comes off the website but stays here.',
    also: ['archived'],
    guide: 'take-it-down',
  },
  {
    word: 'Banner message',
    means: 'A line of news across the top of every page of the website.',
    also: ['announcement bar'],
    guide: 'post-an-announcement',
  },
  {
    word: 'Checkup',
    means:
      'A list of things worth fixing on the website, such as a picture with no description or a link that goes nowhere.',
    guide: 'before-you-publish',
  },
  {
    word: 'Draft',
    means: 'A version only people signed in here can see. Visitors see it once you publish.',
    more: 'Your typing is saved to the draft by itself, so you can stop and come back. The page people see does not change until you publish.',
    guide: 'start-here',
  },
  {
    word: 'Field',
    means: 'One box to fill in, such as a title, a date or a picture.',
  },
  {
    word: 'Hero',
    means: 'The large opening at the top of a page: usually a picture, a headline and a button.',
    guide: 'home-page',
  },
  {
    word: 'Hotspot',
    means:
      'The spot you mark on a picture as the part that matters, so it stays in view when the picture is cropped to fit.',
    more: 'Phones and computers show the same picture in different shapes. A face is usually the right spot to mark.',
    guide: 'images-and-alt',
  },
  {
    word: 'Live preview',
    means:
      'The website shown here with your unpublished changes in it. You can click the words on it to edit them.',
    guide: 'edit-a-page',
  },
  {
    word: 'Popup',
    means: 'A small window that opens over a page to tell visitors something.',
    also: ['pop-up'],
    guide: 'put-up-a-popup',
  },
  {
    word: 'Publish',
    means: 'To put your changes on the website, where everyone can see them.',
    more: 'The website then rebuilds itself, so a change can take a few minutes to appear.',
    also: ['published', 'publishing'],
    guide: 'start-here',
  },
  {
    word: 'Redirect',
    means: 'A rule that sends people from an old web address to the right page.',
    more: 'It keeps old links, bookmarks and search results working after a page is renamed or removed.',
    guide: 'keep-links-working',
  },
  {
    word: 'Saved section',
    means: 'A section kept to use again on other pages, so you do not have to build it twice.',
    guide: 'reuse-sections',
  },
  {
    word: 'Search description',
    means: "The sentence or two under a page's name in Google's results.",
    also: ['meta description'],
    guide: 'seo-fields',
  },
  {
    word: 'Section',
    means: 'One band of a page, such as a picture with text beside it. A page is a stack of them.',
    guide: 'add-a-section',
  },
  {
    word: 'Share link',
    means:
      'A link that shows your unpublished changes to someone who does not sign in here. It stops working after a while.',
    also: ['preview link'],
    guide: 'share-a-preview',
  },
  {
    word: 'Short link',
    means:
      'A short web address you make up, which sends people to a longer one. Handy on a poster.',
    guide: 'short-links',
  },
  {
    word: 'Slug',
    means: 'The last part of a web address: the "about" in example.com/about/.',
    more: 'Changing it changes the address of the page, so links to the old one need a redirect.',
    guide: 'rename-a-page',
  },
  {
    word: 'Synced section',
    means:
      'A saved section that stays the same everywhere. Change it once and every page using it changes.',
    guide: 'synced-sections',
  },
  {
    word: 'Template',
    means: 'A ready-made page to start from, with its sections already in place.',
    also: ['page template'],
    guide: 'page-templates',
  },
  {
    word: 'Trash',
    means: 'Where deleted things wait, so you can put them back if you change your mind.',
    guide: 'take-it-down',
  },
  {
    word: 'Web address',
    means: 'What you type to open a page, such as example.com/about/.',
    also: ['URL'],
    guide: 'rename-a-page',
  },
];
