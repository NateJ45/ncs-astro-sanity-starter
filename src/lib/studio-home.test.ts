// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Studio kit, PORTS.md card 115: Home's dashboard cards (src/lib/studio-home.ts) and the
// Checkup's Fix-it items (src/lib/studio-checkup.ts).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fixItList, publicLine, resolvePageMap, todayLine } from './studio-home.ts';
import { genericRules, runCheckup, unconfirmedRule, type Doc } from './studio-checkup.ts';

// Local-time dates throughout, so the tests pass in any timezone.
const NOW = new Date(2026, 9, 18, 10, 0); // Sunday, October 18, 2026, 10:00 local

describe('the dated greeting', () => {
  it('reads like the WordPress dashboard', () => {
    assert.equal(todayLine(NOW), 'Sunday, October 18');
  });
});

describe('Fix-it list (reusing the Checkup rules)', () => {
  const docs: Doc[] = [
    {
      _id: 'page-a',
      _type: 'page',
      title: 'Plan your visit',
      hero: { asset: { _ref: 'image-abc-10x10-jpg' } },
    },
    {
      _id: 'page-b',
      _type: 'page',
      title: 'Ministries',
      seoDescription: '',
      hero: { asset: { _ref: 'image-def-10x10-jpg' } },
    },
    { _id: 'aboutPage', _type: 'aboutPage', title: 'About', note: 'Founded 1902 [confirm]' },
  ];
  const results = runCheckup(docs, [...genericRules({ seoTypes: ['page'] }), unconfirmedRule()], {
    nameOf: (d) => String(d.title),
    typeTitle: (t) => t,
    now: NOW.getTime(),
  });

  it('names each page with its own Edit link, urgent ones first', () => {
    const { rows, total, more } = fixItList(results, 10);
    assert.deepEqual(
      rows.map((r) => [r.name, r.reason, r.severity]),
      [
        ['Plan your visit', 'A picture needs a description', 'Needs doing'],
        ['Ministries', 'A picture needs a description', 'Needs doing'],
        ['Plan your visit', 'No Google description', 'Worth a look'],
        ['Ministries', 'No Google description', 'Worth a look'],
        ['About', 'Facts to confirm', 'Worth a look'],
      ],
    );
    assert.deepEqual(rows[0].target, { doc: 'page-a', type: 'page', field: 'hero' });
    assert.deepEqual(rows[2].target, { doc: 'page-a', type: 'page', field: 'seoDescription' });
    assert.equal(rows[0].targetLabel, 'Edit');
    assert.equal(total, 5);
    assert.equal(more, 0);
  });

  it('keeps the rest for the Checkup', () => {
    const { rows, more } = fixItList(results, 2);
    assert.equal(rows.length, 2);
    assert.equal(more, 3);
  });

  it('shows a site rule without items as one row, and never "For information"', () => {
    const { rows } = fixItList([
      {
        id: 'site',
        severity: 'Worth a look',
        label: '2 notices past their end date',
        detail: 'Switch them off.',
        target: { pane: 'content;announcement' },
        targetLabel: 'Open the notices',
      },
      { id: 'info', severity: 'For information', label: 'x', detail: 'y' },
    ]);
    assert.deepEqual(
      rows.map((r) => [r.name, r.targetLabel]),
      [['2 notices past their end date', 'Open the notices']],
    );
  });
});

describe('Your pages map', () => {
  const groups = [
    {
      title: 'Main pages',
      links: [
        { title: 'Home', target: { doc: 'homePage' } },
        { title: 'Plan your visit', target: { doc: 'page-visit', type: 'page' } },
      ],
    },
    { title: 'Other pages you built', listType: 'page' },
    { title: 'Empty', listType: 'nothing' },
    {
      title: 'Settings',
      links: [{ title: 'Menus', target: { doc: 'siteSettings', field: 'navItems' } }],
    },
  ];
  const docs = [
    { _id: 'page-visit', _type: 'page', name: 'Plan your visit' },
    { _id: 'page-youth', _type: 'page', name: 'Youth' },
    { _id: 'drafts.page-youth', _type: 'page', name: 'Youth group' },
    { _id: 'drafts.page-new', _type: 'page', name: 'Fall festival' },
    { _id: 'homePage', _type: 'homePage', name: 'Home' },
  ];
  const map = resolvePageMap(groups, docs);

  it('keeps the configured groups in order and drops empty ones', () => {
    assert.deepEqual(
      map.map((g) => g.title),
      ['Main pages', 'Other pages you built', 'Settings'],
    );
  });

  it('lists custom pages not already linked, one per document, by name', () => {
    assert.deepEqual(
      map[1].links.map((l) => [l.title, 'doc' in l.target ? l.target.doc : '', 'draftOnly' in l]),
      [
        ['Fall festival', 'page-new', true],
        ['Youth group', 'page-youth', false],
      ],
    );
  });
});

describe('what Home promises', () => {
  it('owns up to quick updates that publish at once', () => {
    assert.match(publicLine(), /^Nothing is public/);
    assert.match(publicLine([{ job: { kind: 'link' } }]), /^Nothing/);
    assert.match(publicLine([{ job: { kind: 'create', draft: true } }]), /^Nothing/);
    assert.match(publicLine([{ job: { kind: 'toggle' } }]), /straight away/);
  });
});
