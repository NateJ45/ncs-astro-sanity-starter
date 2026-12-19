// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  arrangePalette,
  canSearchDocs,
  dedupeDocs,
  docMatchPatterns,
  matchScore,
  moveActive,
  parseRecents,
  createRows,
  withArticle,
  pushRecent,
  type PaletteItem,
} from './studio-palette.ts';

const item = (
  id: string,
  section: PaletteItem['section'],
  label: string,
  extra: Partial<PaletteItem> = {},
): PaletteItem => ({ id, section, label, action: id, ...extra });

const ITEMS = [
  item('go:home', 'Go to', 'Home'),
  item('go:rsvps', 'Go to', 'RSVPs', { keywords: 'who is coming calendar' }),
  item('create:post', 'Create', 'New post'),
  item('create:event', 'Create', 'New event'),
  item('do:hours', 'Do', 'Change opening hours'),
  item('do:site', 'Do', 'View the website'),
];

describe('matchScore', () => {
  it('needs every typed word', () => {
    assert.ok(matchScore({ label: 'Change opening hours' }, 'open hour') !== null);
    assert.equal(matchScore({ label: 'Change opening hours' }, 'open xyz'), null);
  });
  it('empty query matches everything', () => {
    assert.equal(matchScore({ label: 'Home' }, '  '), 0);
  });
  it('ranks a word start above a scattered match and the label start highest', () => {
    const start = matchScore({ label: 'New post' }, 'new pos') as number;
    const mid = matchScore({ label: 'Old post notes' }, 'pos') as number;
    const scattered = matchScore({ label: 'Questions' }, 'qsn') as number;
    assert.ok(start > mid && mid > scattered);
  });
  it('finds through keywords and hints', () => {
    assert.ok(matchScore({ label: 'RSVPs', keywords: 'calendar' }, 'calendar') !== null);
  });
  it('ignores case and punctuation', () => {
    assert.ok(matchScore({ label: 'Search all content…' }, 'SEARCH, all') !== null);
  });
});

describe('arrangePalette', () => {
  it('shows guides only once something is typed, five at most', () => {
    const guides = Array.from({ length: 8 }, (_, i) =>
      item(`guide:${i}`, 'Guides', `Change part ${i}`),
    );
    const all = [...ITEMS, ...guides];
    assert.ok(!arrangePalette(all, '', []).some((g) => g.title === 'Guides'));
    const typed = arrangePalette(all, 'change', []);
    assert.equal(typed.at(-1)?.title, 'Guides');
    assert.equal(typed.at(-1)?.items.length, 5);
  });
  it('shows recents first, then the rest, when nothing is typed', () => {
    const g = arrangePalette(ITEMS, '', ['create:event', 'gone', 'go:home']);
    assert.deepEqual(
      g.map((x) => x.title),
      ['Recent', 'Go to', 'Create', 'Do'],
    );
    assert.deepEqual(
      g[0].items.map((i) => i.id),
      ['create:event', 'go:home'],
    );
    assert.ok(!g.find((x) => x.title === 'Go to')!.items.some((i) => i.id === 'go:home'));
  });
  it('filters and ranks when typed, and ends with documents', () => {
    const doc = item('doc:a', 'Documents', 'New hope');
    const g = arrangePalette(ITEMS, 'new', [], [doc]);
    assert.deepEqual(
      g.map((x) => x.title),
      ['Create', 'Documents'],
    );
    assert.equal(g[0].items.length, 2);
  });
  it('finds by keyword', () => {
    const g = arrangePalette(ITEMS, 'calendar', []);
    assert.equal(g[0].items[0].id, 'go:rsvps');
  });
  it('returns nothing for no match', () => {
    assert.deepEqual(arrangePalette(ITEMS, 'zzzzzz', []), []);
  });
});

describe('recents', () => {
  it('moves a repeat to the front and caps the list', () => {
    assert.deepEqual(pushRecent(['a', 'b', 'c'], 'c', 3), ['c', 'a', 'b']);
    assert.deepEqual(pushRecent(['a', 'b', 'c'], 'd', 3), ['d', 'a', 'b']);
  });
  it('parses bad storage safely', () => {
    assert.deepEqual(parseRecents(null), []);
    assert.deepEqual(parseRecents('{oops'), []);
    assert.deepEqual(parseRecents('{"a":1}'), []);
    assert.deepEqual(parseRecents('["a",3,"b"]'), ['a', 'b']);
  });
});

describe('moveActive', () => {
  it('wraps both ways and survives an empty list', () => {
    assert.equal(moveActive(0, -1, 4), 3);
    assert.equal(moveActive(3, 1, 4), 0);
    assert.equal(moveActive(2, 1, 0), 0);
  });
});

describe('document search helpers', () => {
  it('builds prefix patterns per word', () => {
    assert.deepEqual(docMatchPatterns('Spring  Sun!'), ['spring*', 'sun*']);
  });
  it('waits for two characters', () => {
    assert.equal(canSearchDocs('e'), false);
    assert.equal(canSearchDocs(' ea '), true);
    assert.equal(canSearchDocs('!!'), false);
  });
  it('keeps one row per document, preferring the draft, capped', () => {
    const rows = [{ _id: 'a' }, { _id: 'drafts.a' }, { _id: 'b' }, { _id: 'c' }];
    assert.deepEqual(
      dedupeDocs(rows, 2).map((r) => r._id),
      ['drafts.a', 'b'],
    );
  });
});

describe('create rows', () => {
  const rows = createRows(
    [
      { type: 'page', one: 'page', noun: 'Page' },
      { type: 'event', one: 'event', noun: 'Event' },
      { type: 'faqItem', one: 'FAQ', noun: 'FAQ' },
    ],
    (type) => type,
  );
  const find = (q: string) =>
    arrangePalette(rows, q, []).flatMap((g) => g.items.map((i) => i.label));

  it('puts the right article on each', () => {
    assert.deepEqual(
      rows.map((r) => r.label),
      ['Add a page', 'Add an event', 'Add an FAQ'],
    );
    assert.equal(withArticle('user'), 'a user');
    assert.equal(withArticle('image'), 'an image');
  });
  it('is found by the words someone would type', () => {
    assert.equal(find('new event')[0], 'Add an event');
    assert.equal(find('add a page')[0], 'Add a page');
  });
});

describe('Open now', () => {
  const open = item('open:view', 'Open now', 'See it on the website');
  it('leads the list, ahead of Recent, when nothing is typed', () => {
    const groups = arrangePalette([open, ...ITEMS], '', ['go:home']);
    assert.deepEqual(
      groups.map((g) => g.title),
      ['Open now', 'Recent', 'Go to', 'Create', 'Do'],
    );
  });
  it('is found by what it says when something is typed', () => {
    const groups = arrangePalette([open, ...ITEMS], 'website', []);
    assert.equal(groups[0].title, 'Open now');
  });
});
