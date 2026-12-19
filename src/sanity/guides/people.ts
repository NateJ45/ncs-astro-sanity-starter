// Safe to edit by hand
// =============================================================================
// Site Guide: adding someone to help (the People tool, PORTS.md card 176)
// =============================================================================
// The People tool (src/sanity/people/, rules in src/lib/studio-people.ts).
// Appended to the guides in content.ts. Not PORTABLE: a site rewords it with its
// own role words (kitConfig.people.roles) and nouns ("a deacon, a secretary").
// Same conventions as content.ts: docs/agent/studio-guides.md.
// =============================================================================

import type { Guide } from './content.ts';

export const peopleGuides = (contactName: string): Guide[] => [
  {
    slug: 'add-a-helper',
    category: 'Housekeeping',
    title: 'Add someone to help with the website',
    icon: 'people',
    lead: 'Invite a colleague or a volunteer to edit the website with you.',
    diy: 'self',
    checked: '2026-12-19',
    body: [
      { kind: 'path', items: ['People'], link: { tool: 'people' } },
      {
        kind: 'p',
        text: `Only administrators have \`People\` in the menu. If you cannot see it, ask ${contactName}.`,
      },
      {
        kind: 'steps',
        items: [
          'Open `People`.',
          'Under `Invite someone`, type `Their name` and `Their email address`, the one they will sign in with.',
          'Under `What can they do?`, pick `Helper` or `Administrator`.',
          'Click `Send the invitation`. Sanity, the company that runs this editor, emails them a link.',
          'Once they accept and sign in, they are listed under `Who can edit the website`.',
        ],
      },
      { kind: 'h', text: 'Helper or Administrator?' },
      {
        kind: 'table',
        head: ['Kind', 'What they can do'],
        rows: [
          [
            '`Helper`',
            'Change and publish anything. They see fewer tools, and cannot delete anything for good.',
          ],
          [
            '`Administrator`',
            'Everything, including inviting people and deleting for good. Keep this for one or two people.',
          ],
        ],
      },
      { kind: 'h', text: 'Change or remove someone' },
      {
        kind: 'p',
        text: 'This is done on Sanity\u2019s own website: go to **sanity.io/manage**, sign in, pick the website, then `Members`. Removing someone never deletes what they wrote.',
      },
      {
        kind: 'fold',
        fix: true,
        title: 'The person I invited never got the email',
        body: [
          {
            kind: 'p',
            text: 'Ask them to look in their spam folder. Then, under `Waiting to accept`, click `Send again` for a fresh link. `Cancel` stops the old one working.',
          },
        ],
      },
      {
        kind: 'fold',
        title: 'I cannot pick Helper',
        body: [
          {
            kind: 'p',
            text: 'The free Sanity plan has no such role. Invite them as an `Administrator`, and once they have accepted, turn on `Simple view` beside their name. From their next visit they see the simpler Studio.',
          },
        ],
      },
    ],
  },
];
