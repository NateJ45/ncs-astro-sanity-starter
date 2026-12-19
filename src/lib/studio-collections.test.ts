// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  deriveCollection,
  plural,
  setCollectionClock,
  emptyCopy,
  collectionQuery,
  dayText,
  eventStillOn,
  tabsFor,
  filterRows,
  nextSort,
  rangeText,
  rowsFromDocs,
  sortRows,
  tabCounts,
  thumbUrl,
  type RawDoc,
} from './studio-collections.ts';

const NOW = Date.parse('2026-12-12T15:00:00Z');
setCollectionClock('America/New_York');

const str = (name: string, type = 'string') => ({ name, type });
/** A post, a page, an event and a notice, as a site's schema would declare them. */
const TYPES = {
  post: {
    name: 'post',
    title: 'Post',
    fields: [
      str('title'),
      str('slug', 'slug'),
      str('date', 'date'),
      str('publishAt', 'datetime'),
      { name: 'categories', title: 'Topics', type: 'array', of: [{ type: 'reference' }] },
      str('coverImage', 'accessibleImage'),
    ],
  },
  page: { name: 'page', title: 'Page', fields: [str('title'), str('publishAt', 'datetime')] },
  event: {
    name: 'event',
    title: 'Event',
    fields: [
      str('title'),
      { name: 'start', title: 'Starts', type: 'datetime' },
      str('end', 'datetime'),
      str('location'),
    ],
  },
  notice: {
    name: 'notice',
    title: 'Notice',
    fields: [
      str('internalTitle'),
      str('message', 'text'),
      str('startDate', 'date'),
      str('endDate', 'date'),
    ],
  },
};
const COLLECTIONS = {
  post: deriveCollection(TYPES.post, { emptyLead: 'Your news lives here.' }, '/journal/'),
  page: deriveCollection(TYPES.page, {}, '/'),
  event: deriveCollection(TYPES.event, {}, '/events/'),
  notice: deriveCollection(TYPES.notice),
};
const post = COLLECTIONS.post;

test('a table is worked out from the schema', () => {
  assert.equal(post.title, 'Posts');
  assert.equal(post.newLabel, 'New post');
  assert.equal(post.groq.title, 'title');
  assert.equal(post.groq.date, 'date');
  assert.equal(post.groq.extra, 'categories[0]->title');
  assert.equal(post.extraLabel, 'Topics');
  assert.equal(post.groq.thumb, 'coverImage.asset->url');
  assert.deepEqual(post.defaultSort, { key: 'date', dir: 'desc' });
  assert.deepEqual(post.tabs, ['all', 'live', 'drafts', 'scheduled']);
  const { notice, event, page } = COLLECTIONS;
  assert.equal(notice.groq.title, 'internalTitle');
  assert.equal(notice.dateIsRange, true);
  assert.equal(notice.endsAtField, 'endDate');
  assert.equal(event.timed, true);
  assert.equal(event.dateLabel, 'Starts');
  assert.equal(event.showTime, true);
  assert.equal(page.hasThumb, false);
  assert.equal(page.dateLabel, null);
});

test('a row shows one picture: its own photo, or the page when it has none', () => {
  assert.equal(COLLECTIONS.page.pagePicture, true);
  assert.equal(post.hasThumb, true);
  assert.equal(post.pagePicture, false);
  assert.equal(deriveCollection(TYPES.post, { pagePicture: true }).pagePicture, true);
  assert.equal(deriveCollection(TYPES.post, { hasThumb: false }).pagePicture, true);
  assert.equal(deriveCollection(TYPES.page, { groq: { thumb: 'cover' } }).pagePicture, false);
});

test('a site overrides any part, and a second table can filter one type', () => {
  const filtered = deriveCollection(TYPES.post, {
    title: 'Press',
    filter: 'category == "press"',
    groq: { extra: 'publication' },
  });
  assert.equal(filtered.title, 'Press');
  assert.equal(filtered.noun, 'press');
  assert.equal(filtered.groq.extra, 'publication');
  assert.equal(filtered.groq.date, 'date');
  assert.ok(collectionQuery(filtered).includes('category == "press"'));
  assert.ok(!collectionQuery(post).includes('press'));
  // A type with nothing the rules know still gives a working table.
  const bare = deriveCollection({ name: 'thing' });
  assert.equal(bare.title, 'things');
  assert.equal(bare.groq.title, 'title');
});

test('plurals read right', () => {
  for (const [one, many] of [
    ['Category', 'Categories'],
    ['Post', 'Posts'],
    ['Series', 'Series'],
    ['Box', 'Boxes'],
    ['Day', 'Days'],
    ['Class', 'Classes'],
    ['Testimonials', 'Testimonials'],
  ])
    assert.equal(plural(one), many);
});

const docs: RawDoc[] = [
  {
    _id: 'a',
    title: 'Grace',
    slug: 'grace',
    date: '2026-12-07',
    _updatedAt: '2026-12-08T10:00:00Z',
  },
  {
    _id: 'drafts.a',
    title: 'Grace, edited',
    slug: 'grace',
    date: '2026-12-07',
    _updatedAt: '2026-12-11T10:00:00Z',
  },
  { _id: 'drafts.b', title: 'Brand new', date: '2026-12-14', _updatedAt: '2026-12-12T10:00:00Z' },
  {
    _id: 'c',
    title: 'Old one',
    slug: 'old',
    date: '2025-01-05',
    _updatedAt: '2025-01-06T10:00:00Z',
  },
  {
    _id: 'drafts.d',
    title: 'Later',
    date: '2026-12-21',
    publishAt: '2026-12-20T14:00:00Z',
    _updatedAt: '2026-12-10T10:00:00Z',
  },
];

test('a draft and its published copy are one row, with the draft words and Changes', () => {
  const rows = rowsFromDocs(docs, post, NOW);
  assert.equal(rows.length, 4);
  const a = rows.find((r) => r.id === 'a');
  assert.equal(a?.title, 'Grace, edited');
  assert.equal(a?.state, 'changes');
  assert.equal(a?.address, '/journal/grace/');
  assert.equal(a?.updatedAt, '2026-12-11T10:00:00Z');
});

test('states: live, draft, scheduled', () => {
  const rows = rowsFromDocs(docs, post, NOW);
  const state = (id: string) => rows.find((r) => r.id === id)?.state;
  assert.equal(state('c'), 'live');
  assert.equal(state('b'), 'draft');
  assert.equal(state('d'), 'scheduled');
});

test('tab counts never overlap and add up to All', () => {
  const c = tabCounts(rowsFromDocs(docs, post, NOW), post);
  assert.deepEqual(c, { all: 4, live: 2, drafts: 1, scheduled: 1 });
  assert.equal(c.live + c.drafts + c.scheduled, c.all);
});

test('a notice past its end date is Ended and still sits in Live', () => {
  const rows = rowsFromDocs(
    [{ _id: 'n', title: 'Snow', date: '2026-12-01T05:00:00Z', dateEnd: '2026-12-02T05:00:00Z' }],
    COLLECTIONS.notice,
    NOW,
  );
  assert.equal(rows[0].state, 'ended');
  assert.equal(tabCounts(rows, COLLECTIONS.notice).live, 1);
  assert.equal(rows[0].dateText, 'Dec 1, 2026 to Dec 2, 2026');
});

test('filter by tab and by words in the title or web address', () => {
  const rows = rowsFromDocs(docs, post, NOW);
  assert.deepEqual(
    filterRows(rows, 'drafts', '').map((r) => r.id),
    ['b'],
  );
  assert.deepEqual(
    filterRows(rows, 'all', 'GRACE').map((r) => r.id),
    ['a'],
  );
  assert.deepEqual(
    filterRows(rows, 'all', 'journal old').map((r) => r.id),
    ['c'],
  );
  assert.deepEqual(filterRows(rows, 'live', 'brand'), []);
});

test('sorting: date, title, updated; empty values go last either way', () => {
  const rows = rowsFromDocs([...docs, { _id: 'e', title: 'No date' }], post, NOW);
  const ids = (k: 'title' | 'date' | 'updated', d: 'asc' | 'desc') =>
    sortRows(rows, k, d).map((r) => r.id);
  assert.deepEqual(ids('date', 'desc'), ['d', 'b', 'a', 'c', 'e']);
  assert.deepEqual(ids('date', 'asc'), ['c', 'a', 'b', 'd', 'e']);
  assert.equal(ids('title', 'asc')[0], 'b');
  assert.equal(ids('updated', 'desc')[0], 'b');
  assert.equal(ids('updated', 'desc').at(-1), 'e');
});

test('nextSort: new key starts sensibly, same key flips', () => {
  assert.deepEqual(nextSort({ key: 'date', dir: 'desc' }, 'title'), { key: 'title', dir: 'asc' });
  assert.deepEqual(nextSort({ key: 'title', dir: 'asc' }, 'title'), { key: 'title', dir: 'desc' });
  assert.deepEqual(nextSort({ key: 'title', dir: 'asc' }, 'date'), { key: 'date', dir: 'desc' });
});

test('dates read as the day where the site is, plain dates never shift', () => {
  assert.equal(dayText('2026-12-07'), 'Dec 7, 2026');
  assert.equal(dayText('2026-12-14T23:30:00Z', true), 'Dec 14, 2026, 6:30 PM');
  assert.equal(dayText(null), '');
  assert.equal(rangeText(null, '2026-12-02'), 'Until Dec 2, 2026');
  assert.equal(rangeText(null, null), 'No dates set');
});

test('untitled documents still get a named row; pages have no thumbnail or date column', () => {
  const rows = rowsFromDocs(
    [{ _id: 'p', slug: 'x', thumb: 'https://cdn/x.jpg' }],
    COLLECTIONS.page,
    NOW,
  );
  assert.equal(rows[0].title, 'Untitled page');
  assert.equal(rows[0].thumb, null);
  assert.equal(rows[0].address, '/x/');
});

test('thumbnails are cropped small; every query projects the columns', () => {
  assert.equal(thumbUrl('https://cdn/x.jpg'), 'https://cdn/x.jpg?w=96&h=96&fit=crop&auto=format');
  assert.equal(thumbUrl(null), null);
  for (const def of Object.values(COLLECTIONS)) {
    const q = collectionQuery(def);
    for (const k of ['"title"', '"date"', '"extra"', '"thumb"', 'versions.**'])
      assert.ok(q.includes(k));
  }
});

test('events: coming up is start ahead, end ahead, or repeating with no last day or one ahead', () => {
  const on = (e: Parameters<typeof eventStillOn>[0]) => eventStillOn(e, NOW);
  assert.equal(on({ date: '2026-12-13T15:00:00Z' }), true);
  assert.equal(on({ date: '2026-12-10T15:00:00Z' }), false);
  assert.equal(on({ date: '2026-12-10T15:00:00Z', dateEnd: '2026-12-13T15:00:00Z' }), true);
  assert.equal(on({ date: '2026-01-04T15:00:00Z', repeats: 'weekly' }), true);
  assert.equal(on({ date: '2026-01-04T15:00:00Z', repeats: 'weekly', endsOn: '2026-12-20' }), true);
  assert.equal(
    on({ date: '2026-01-04T15:00:00Z', repeats: 'weekly', endsOn: '2026-12-01' }),
    false,
  );
  assert.equal(on({ date: '2026-01-04T15:00:00Z', repeats: 'none' }), false);
  assert.equal(on({}), false);
});

test('events table: tabs are Coming up, Past, Drafts; opens on Coming up, soonest first', () => {
  const ev = COLLECTIONS.event;
  assert.deepEqual(
    tabsFor(ev).map((t) => t.label),
    ['Coming up', 'Past', 'Drafts'],
  );
  assert.equal(ev.defaultTab, 'coming');
  assert.deepEqual(ev.tabSort?.coming, { key: 'date', dir: 'asc' });
  assert.deepEqual(ev.tabSort?.past, { key: 'date', dir: 'desc' });
  const rows = rowsFromDocs(
    [
      { _id: 'a', title: 'Soon', date: '2026-12-20T15:00:00Z' },
      { _id: 'b', title: 'Later', date: '2027-02-01T15:00:00Z' },
      { _id: 'c', title: 'Done', date: '2026-11-01T15:00:00Z' },
      { _id: 'd', title: 'Weekly study', date: '2026-01-04T15:00:00Z', repeats: 'weekly' },
      { _id: 'drafts.e', title: 'Idea', date: '2026-12-30T15:00:00Z' },
    ],
    ev,
    NOW,
  );
  assert.deepEqual(tabCounts(rows, ev), { coming: 4, past: 1, drafts: 1 });
  assert.deepEqual(
    sortRows(filterRows(rows, 'coming', ''), 'date', 'asc').map((r) => r.id),
    ['d', 'a', 'e', 'b'],
  );
  assert.deepEqual(
    filterRows(rows, 'past', '').map((r) => r.id),
    ['c'],
  );
  assert.ok(collectionQuery(ev).includes('repeats'));
});

test('empty copy: a bare list offers create, a filtered tab is calm with no button', () => {
  const bare = emptyCopy(COLLECTIONS.post, 'all');
  assert.equal(bare.title, 'No posts yet.');
  assert.equal(bare.lead, 'Your news lives here.');
  assert.equal(bare.create, true);
  for (const type of Object.keys(COLLECTIONS) as Array<keyof typeof COLLECTIONS>) {
    assert.ok(COLLECTIONS[type].emptyLead.length > 10);
    for (const tab of ['live', 'drafts', 'scheduled', 'coming', 'past'] as const) {
      const c = emptyCopy(COLLECTIONS[type], tab);
      assert.equal(c.create, false);
      assert.ok(c.title && !c.title.includes('\u2014'));
    }
  }
});

test('a drag order is the first sort, and a site can add its own tabs and make a list read-only', () => {
  const def = deriveCollection(
    {
      name: 'tier',
      title: 'Tier',
      fields: [
        { name: 'title', type: 'string' },
        { name: 'orderRank', type: 'string' },
      ],
    },
    { tabs: ['all', { key: 'sold', label: 'Sold', filter: 'sold == true' }], readOnly: true },
  );
  assert.deepEqual(def.defaultSort, { key: 'rank', dir: 'asc' });
  assert.equal(def.readOnly, true);
  const query = collectionQuery(def);
  assert.match(query, /"rank": orderRank/);
  assert.match(query, /"marks": \{"sold": sold == true\}/);
  const rows = rowsFromDocs(
    [
      { _id: 'b', title: 'B', rank: '0|b', marks: { sold: true } },
      { _id: 'a', title: 'A', rank: '0|c', marks: { sold: null } },
      { _id: 'z', title: 'Z' },
    ],
    def,
  );
  assert.deepEqual(
    sortRows(rows, 'rank', 'asc').map((r) => r.id),
    ['b', 'a', 'z'],
  );
  assert.deepEqual(tabCounts(rows, def), { all: 3, sold: 1 });
  assert.deepEqual(
    filterRows(rows, 'sold', '').map((r) => r.id),
    ['b'],
  );
  assert.equal(tabsFor(def)[1].label, 'Sold');
});

test('archived documents wait in their own tab, not under All', () => {
  const def = deriveCollection({ name: 'page', fields: [{ name: 'archived', type: 'boolean' }] });
  const rows = rowsFromDocs([{ _id: 'a', archived: true }, { _id: 'b' }], def);
  assert.deepEqual(
    filterRows(rows, 'all', '').map((r) => r.id),
    ['b'],
  );
  assert.deepEqual(
    filterRows(rows, 'archived', '').map((r) => r.id),
    ['a'],
  );
});
