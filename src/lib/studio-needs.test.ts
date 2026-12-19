// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// Home's "Needs you" list (src/lib/studio-needs.ts): merging and ordering.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isRecentWorthy,
  mergeNeeds,
  needsAttention,
  needsSummary,
  savedSectionsLine,
} from './studio-needs.ts';

const NOW = Date.parse('2026-12-12T18:00:00Z');
const ago = (h: number) => new Date(NOW - h * 3_600_000).toISOString();
const ahead = (h: number) => new Date(NOW + h * 3_600_000).toISOString();

describe('mergeNeeds', () => {
  it('puts urgent findings first, then people waiting, drafts, worth-a-look, sign-ups', () => {
    const items = mergeNeeds(
      {
        rsvps: [
          {
            key: 'r',
            name: 'Brunch',
            startsAt: ahead(48),
            going: 4,
            waiting: 0,
            docId: 'e1',
            docType: 'event',
          },
        ],
        drafts: [
          {
            id: 'd1',
            type: 'page',
            typeTitle: 'Page',
            name: 'Kids',
            updatedAt: ago(1),
            published: true,
          },
        ],
        findings: [
          {
            key: 'a',
            name: 'Visit',
            reason: 'No description',
            severity: 'Worth a look',
            targetLabel: 'Edit',
          },
          {
            key: 'b',
            name: 'Home',
            reason: 'Broken link',
            severity: 'Needs doing',
            target: { doc: 'homePage' },
            targetLabel: 'Edit',
          },
          { key: 'c', name: 'FYI', reason: 'x', severity: 'For information', targetLabel: 'Open' },
        ],
        messages: [{ key: 'm1', from: 'Ann', form: 'Contact', receivedAt: ago(3) }],
      },
      NOW,
    );
    assert.deepEqual(
      items.map((i) => i.key),
      ['fix:b', 'message:m1', 'draft:d1', 'fix:a', 'rsvp:r'],
    );
    assert.equal(items[0].pill, 'fix');
    assert.deepEqual(items[0].target, { doc: 'homePage' });
    assert.equal(items[2].pill, 'changes');
    assert.equal(items[3].pill, 'look');
    assert.deepEqual(items[3].target, { tool: 'checkup' });
  });

  it('orders newest first inside a tier', () => {
    const items = mergeNeeds(
      {
        messages: [
          { key: 'old', from: 'A', form: 'Contact', receivedAt: ago(30) },
          { key: 'new', from: 'B', form: 'Prayer', receivedAt: ago(1) },
        ],
        drafts: [
          {
            id: 'x',
            type: 'post',
            typeTitle: 'Post',
            name: 'X',
            updatedAt: ago(5),
            published: false,
          },
          {
            id: 'y',
            type: 'post',
            typeTitle: 'Post',
            name: 'Y',
            updatedAt: ago(2),
            published: false,
          },
        ],
      },
      NOW,
    );
    assert.deepEqual(
      items.map((i) => i.key),
      ['message:new', 'message:old', 'draft:y', 'draft:x'],
    );
    assert.equal(items[2].pill, 'draft');
  });

  it('leaves out scheduled drafts, past events and events with nobody signed up', () => {
    const items = mergeNeeds(
      {
        drafts: [
          {
            id: 's',
            type: 'announcement',
            typeTitle: 'Notice',
            name: 'Later',
            updatedAt: ago(1),
            published: false,
            publishAt: ahead(5),
          },
          {
            id: 'due',
            type: 'announcement',
            typeTitle: 'Notice',
            name: 'Overdue',
            updatedAt: ago(1),
            published: false,
            publishAt: ago(5),
          },
        ],
        rsvps: [
          {
            key: 'past',
            name: 'Past',
            startsAt: ago(5),
            going: 3,
            waiting: 0,
            docId: null,
            docType: null,
          },
          {
            key: 'empty',
            name: 'Empty',
            startsAt: ahead(5),
            going: 0,
            waiting: 0,
            docId: null,
            docType: null,
          },
          {
            key: 'soon',
            name: 'Soon',
            startsAt: ahead(5),
            going: 0,
            waiting: 2,
            docId: null,
            docType: null,
          },
        ],
      },
      NOW,
    );
    assert.deepEqual(
      items.map((i) => i.key),
      ['draft:due', 'rsvp:soon'],
    );
    assert.deepEqual(items[1].target, { tool: 'rsvps' });
    assert.equal(items[1].detail, '0 coming, 2 waiting');
  });

  it('puts things due for a refresh after worth-a-look, oldest first, before sign-ups', () => {
    const items = mergeNeeds(
      {
        stale: [
          { id: 'n1', type: 'announcement', name: 'Picnic', why: 'Still showing', age: 3 },
          { id: 'p1', type: 'page', name: 'History', why: 'Not changed since June', age: 200 },
        ],
        findings: [
          { key: 'a', name: 'Visit', reason: 'x', severity: 'Worth a look', targetLabel: 'Edit' },
        ],
      },
      NOW,
    );
    assert.deepEqual(
      items.map((i) => i.key),
      ['fix:a', 'stale:p1', 'stale:n1'],
    );
    assert.equal(items[1].pill, 'look');
    assert.deepEqual(items[1].target, { doc: 'p1', type: 'page' });
    assert.equal(needsSummary(items), '1 thing needs you');
  });

  it('copes with missing sources', () => {
    assert.deepEqual(mergeNeeds({}, NOW), []);
    assert.deepEqual(mergeNeeds({ findings: null, drafts: null }, NOW), []);
  });
});

describe('needsSummary and needsAttention', () => {
  it('counts everything but sign-ups, and flags people waiting', () => {
    const items = mergeNeeds(
      {
        drafts: [
          {
            id: 'd',
            type: 'page',
            typeTitle: 'Page',
            name: 'P',
            updatedAt: ago(1),
            published: false,
          },
        ],
      },
      NOW,
    );
    assert.equal(needsSummary(items), '1 thing needs you');
    assert.equal(needsAttention(items), false);
    assert.equal(needsSummary([]), null);
    const more = mergeNeeds(
      { messages: [{ key: 'm', from: 'A', form: 'Contact', receivedAt: ago(1) }] },
      NOW,
    );
    assert.equal(needsAttention(more), true);
    assert.equal(needsSummary([...items, ...more]), '2 things need you');
  });
});

describe('saved sections (E7)', () => {
  const draft = (id: string, type: string, h: number, name = id) => ({
    id,
    type,
    typeTitle: type,
    name,
    updatedAt: ago(h),
    published: false,
  });
  const many = Array.from({ length: 14 }, (_, i) => draft(`s${i}`, 'sectionPreset', 24 * 47 + i));

  it('folds every unpublished saved section into one row', () => {
    const items = mergeNeeds({ drafts: [...many, draft('p1', 'page', 1, 'Kids')] }, NOW);
    assert.equal(items.length, 2);
    const row = items.find((i) => i.key === 'draft:saved-sections');
    assert.equal(row?.title, '14 saved sections are still drafts');
    assert.deepEqual(row?.target, { pane: 'pages;sectionPreset' });
    // The page keeps its own row, first.
    assert.equal(items[0].title, 'Kids');
  });
  it('does not count the folded row as a thing that needs you', () => {
    const items = mergeNeeds({ drafts: many }, NOW);
    assert.equal(needsSummary(items), null);
    assert.equal(needsAttention(items), false);
  });
  it('says one in the singular and adds nothing when there are none', () => {
    assert.equal(savedSectionsLine(1), '1 saved section is still a draft');
    assert.equal(mergeNeeds({ drafts: [] }, NOW).length, 0);
    const one = mergeNeeds({ drafts: [draft('s', 'sectionPreset', 5)] }, NOW);
    assert.equal(one[0].title, '1 saved section is still a draft');
  });
  it('a scheduled saved section is left to Coming up like any draft', () => {
    const d = { ...draft('s', 'sectionPreset', 5), publishAt: ahead(5) };
    assert.equal(mergeNeeds({ drafts: [d] }, NOW).length, 0);
  });
});

describe('Recent edits (E8)', () => {
  it('never lists the Trash record of something that was moved to the Trash', () => {
    assert.equal(isRecentWorthy('trashedItem'), false);
    assert.equal(isRecentWorthy('post'), true);
    assert.equal(isRecentWorthy('page'), true);
  });
});
