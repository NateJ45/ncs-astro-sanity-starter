// Safe to edit by hand
// =============================================================================
// Site Guide: short links and QR codes (PORTS.md card 171)
// =============================================================================
// Appended to the guides in content.ts (guides.push). Same conventions as
// content.ts: docs/agent/studio-guides.md.
// =============================================================================

import type { Guide } from './content.ts';
import { site } from '../../data/site.ts';

export const linkGuides: Guide[] = [
  {
    slug: 'short-links',
    category: 'Sharing and links',
    title: 'Make a short link like /spring',
    icon: 'link',
    lead: 'A short address for a flyer, a card or a slide, that goes wherever you point it.',
    diy: 'self',
    checked: '2026-12-19',
    body: [
      {
        kind: 'p',
        text: `A short link is one easy word after the website's address, like **${site.domain}/spring**. It can go to a page on the website or to another website, such as a sign-up sheet.`,
      },
      { kind: 'h', text: 'Make one' },
      {
        kind: 'path',
        items: ['Quick update', 'Make a short link'],
        link: { create: 'shortLink' },
      },
      {
        kind: 'steps',
        items: [
          'Open `Quick update` and pick `Make a short link`.',
          'Type the word under `Short address`, like **spring**. The full address shows underneath.',
          'Under `Where does it go?`, pick `A page on this website` and choose the page, or `Another website` and paste its address.',
          'Leave `For now` picked, unless the link will never change.',
          'For one event, pick a `Last day`. The link stops working at the first website update after it.',
          'Press `Publish`. It works after the next website update, usually within a few minutes.',
        ],
      },
      { kind: 'h', text: 'Change or end one' },
      {
        kind: 'path',
        items: ['Content', 'Pages', 'Short links'],
        link: { pane: 'pages;shortLink' },
      },
      {
        kind: 'bullets',
        items: [
          'To send it somewhere else next year, pick a new page or address and publish. Printed flyers keep working.',
          'To end it now, set the `Last day` to yesterday and publish.',
          'If you change the address of a page, a short link to it follows by itself.',
        ],
      },
      {
        kind: 'fold',
        title: 'A red note says the word is taken',
        body: [
          {
            kind: 'p',
            text: 'A page, another short link or a part of the website already uses it. Pick another word, like **spring-2027**.',
          },
        ],
      },
      { kind: 'seealso', items: ['qr-codes', 'keep-links-working'] },
    ],
  },
  {
    slug: 'qr-codes',
    category: 'Sharing and links',
    title: 'Make a QR code for print',
    icon: 'link',
    lead: 'A code people scan with their phone camera, ready to print.',
    diy: 'self',
    checked: '2026-12-19',
    body: [
      {
        kind: 'steps',
        items: [
          'Open the [short link](guide:short-links) or the page people should reach. It must be published.',
          'Click the three dots beside `Publish` at the bottom right and choose `QR code`.',
          'Press `Download SVG` for anything printed, or `Download PNG` for Word or slides.',
          'Print it at least an inch wide, with white space around it, and scan it with your own phone before printing a whole run.',
        ],
      },
      {
        kind: 'callout',
        tone: 'positive',
        title: 'Use a short link for anything printed.',
        text: 'You can point the short link somewhere new later and the printed code keeps working. A code made from a page holds that page\u2019s address for good.',
      },
      {
        kind: 'callout',
        tone: 'caution',
        title: 'Is the website on its own address yet?',
        text: 'If it is still on a temporary address, codes made now point there. Make them again after the move.',
      },
      { kind: 'seealso', items: ['short-links'] },
    ],
  },
];
