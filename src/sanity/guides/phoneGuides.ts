// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// =============================================================================
// Site Guide entries for the Studio app and earlier versions (PORTS.md card 125)
// =============================================================================
// Three guides every site with the Studio kit shares: putting the Studio on a
// phone's home screen, posting a photo from the phone, and going back to an
// earlier version. Kept apart from the site's own content.ts (which every fork
// rewrites) so a fork keeps them by keeping one line there:
//
//     guides.push(...phoneGuides(SITE.contactName));
//
// Same conventions as content.ts (docs/agent/studio-guides.md). "See also" and the
// links name only these three, so they work whatever a site calls its other guides.
// =============================================================================

import type { Guide } from './content.ts';

export const PHONE_GUIDE_SLUGS = ['studio-on-your-phone', 'post-a-photo', 'earlier-versions'];

/** Names in these guides that belong to the phone or its browser, not to the Studio. */
export const PHONE_OUTSIDE_NAMES = [
  'Share',
  'Add to Home Screen',
  'Add to Home screen',
  'Add',
  'Install app',
  'Install',
  'Remove',
];

const CHECKED = '2026-12-19';

/** The starter's guide sections these three sit in. */
type PhoneSection = 'Start here' | 'Pictures' | 'Housekeeping';

/**
 * `skip` leaves out a guide this Studio has no use for: 'post-a-photo' with no `postPhoto` in
 * kit.config.ts, 'earlier-versions' with no nightly backup to look in.
 *
 * `sections` is for a site whose guide has other sections (card 245): which of its own each
 * of these goes in, such as `{ Pictures: 'Photos', Housekeeping: 'Looking after the site' }`.
 */
export function phoneGuides(
  contactName: string,
  skip: string[] = [],
  sections: Partial<Record<PhoneSection, Guide['category']>> = {},
): Guide[] {
  const all: (Omit<Guide, 'category'> & { category: PhoneSection })[] = [
    {
      slug: 'studio-on-your-phone',
      category: 'Start here',
      title: "Put the Studio on your phone's home screen",
      icon: 'home',
      lead: 'An icon on your phone that opens the Studio like an app, ready for a quick update.',
      diy: 'self',
      checked: CHECKED,
      body: [
        {
          kind: 'p',
          text: 'You do this once on each phone. After that the Studio opens from its own icon, full screen. Sign in the first time and it remembers you.',
        },
        { kind: 'h', text: 'On an iPhone or iPad' },
        {
          kind: 'steps',
          items: [
            'Open **Safari** and go to the website address with **/studio** on the end.',
            'Sign in.',
            'Tap the `Share` button, the square with an arrow pointing up. On some iPhones it is behind the button with three dots.',
            'Scroll down and tap `Add to Home Screen`.',
            'Keep the name or change it, then tap `Add`.',
          ],
        },
        { kind: 'h', text: 'On an Android phone' },
        {
          kind: 'steps',
          items: [
            'Open **Chrome** and go to the website address with **/studio** on the end.',
            'Sign in.',
            'Tap the menu with three dots at the top right.',
            'Tap `Install app`, or `Add to Home screen` on some phones, then `Install`.',
          ],
        },
        {
          kind: 'fold',
          title: 'There is no signal',
          body: [
            {
              kind: 'p',
              text: 'The Studio opens and says you are offline. Wait until you are back online before you change anything important, so you can see it was saved.',
            },
          ],
        },
        {
          kind: 'fold',
          title: 'Take it off again',
          body: [
            {
              kind: 'p',
              text: `Press and hold the icon and remove it, like any app. Nobody else is signed out. Stuck? Ask ${contactName}.`,
            },
          ],
        },
        { kind: 'seealso', items: ['post-a-photo'] },
      ],
    },
    {
      slug: 'post-a-photo',
      category: 'Pictures',
      title: 'Post a photo from your phone',
      icon: 'image',
      lead: 'Take a photo, say what it shows, and put it in a gallery or a new post.',
      diy: 'self',
      checked: CHECKED,
      body: [
        { kind: 'path', items: ['Quick update', 'Post a photo'], link: { tool: 'quick-update' } },
        {
          kind: 'steps',
          items: [
            'Open `Quick update` in the menu and tap `Post a photo`.',
            'Tap `Take a photo` to use the camera, or `Choose from your photos`.',
            'Under `Describe the photo`, say what is in it for somebody who cannot see it: "Children building a snowman by the front door", not "IMG_2041".',
            'Under `Where should it go?`, pick a gallery on one of the pages, or a new post.',
            'Tap `Save as a draft`, then `Open it to check and publish`.',
            'Look it over and press `Publish`.',
          ],
        },
        {
          kind: 'callout',
          tone: 'caution',
          title: 'Photos of people',
          text: 'Only post a photo of a child if their parent or guardian is happy for you to, and never with their name.',
        },
        {
          kind: 'fold',
          title: 'What happens to the photo on the way',
          body: [
            {
              kind: 'p',
              text: 'A big photo is made smaller so that it loads quickly, and the hidden details a phone adds, such as where it was taken, are left behind.',
            },
          ],
        },
        { kind: 'seealso', items: ['studio-on-your-phone', 'earlier-versions'] },
      ],
    },
    {
      slug: 'earlier-versions',
      category: 'Housekeeping',
      title: 'Go back to an earlier version',
      icon: 'restore',
      lead: 'Put a page back the way it was, up to two weeks ago.',
      diy: 'mixed',
      checked: CHECKED,
      body: [
        { kind: 'h', text: 'From the last three days' },
        {
          kind: 'steps',
          items: [
            'Open the page and click `History`, at the top of its boxes.',
            'A list of every change opens, with who made it and when. Click one to see the page as it was then.',
            'To go back to it, press `Revert to revision` at the bottom right, and say yes.',
          ],
        },
        { kind: 'h', text: 'From the last two weeks' },
        {
          kind: 'p',
          text: 'The website keeps a backup of every night. `Earlier versions` looks inside them.',
        },
        {
          kind: 'steps',
          items: [
            'Open the page. In the row of small icons at its top right, or in the three dots there, choose `Earlier versions`.',
            'Press `Look for this page in the backups`. It takes two or three minutes, and you can keep working.',
            'Each night says which parts of the page were different then.',
            'Pick the night you want and press `Put this version back as a draft`, then `Yes, put it back`.',
            'Look the page over and press `Publish`.',
          ],
        },
        {
          kind: 'callout',
          tone: 'primary',
          title: 'It comes back as a draft.',
          text: 'Visitors see nothing until you publish. Changed your mind? Click the three dots beside `Publish` at the bottom right and choose `Discard changes`.',
        },
        {
          kind: 'fold',
          title: 'It is not switched on, or the page is older than two weeks',
          body: [{ kind: 'p', text: `Ask ${contactName}, and say which day you want back.` }],
        },
        { kind: 'seealso', items: ['post-a-photo'] },
      ],
    },
  ];
  return all
    .filter((g) => !skip.includes(g.slug))
    .map((g) => ({
      ...g,
      category: (sections[g.category] ?? g.category) as string as Guide['category'],
      body: g.body
        .map((b) =>
          b.kind === 'seealso' ? { ...b, items: b.items.filter((i) => !skip.includes(i)) } : b,
        )
        .filter((b) => b.kind !== 'seealso' || b.items.length > 0),
    }));
}
