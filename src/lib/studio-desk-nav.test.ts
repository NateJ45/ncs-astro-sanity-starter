// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  OVERVIEW_PANE,
  backLinkFor,
  parseIntentGroup,
  tableForType,
  breadcrumbText,
  deskGroups,
  deskPath,
  deskRedirect,
  groupId,
  sidebarTarget,
  deskModel,
  flatItems,
  hasSecondList,
  rowFacts,
  setDeskModel,
  shortTitle,
  type DeskItem,
} from './studio-desk-nav.ts';

/** A small desk, as readDesk() would return it. */
const table = (type: string, title: string, id = type): DeskItem => ({
  id,
  title,
  type,
  kind: 'list',
  table: true,
});
const folder = (id: string, title: string, items: DeskItem[]): DeskItem => ({
  id,
  title,
  kind: 'folder',
  items,
});
const DESK: DeskItem[] = [
  { id: 'siteSettings', title: 'Site settings', type: 'siteSettings', kind: 'document' },
  folder('pages', 'Pages', [
    { id: 'homePage', title: 'Home', type: 'homePage', kind: 'document' },
    table('page', 'Custom pages (build your own)'),
    table('redirect', 'Redirects (old links)'),
  ]),
  folder('news', 'News', [
    { id: 'newsPage', title: 'News page', type: 'newsPage', kind: 'document' },
    table('post', 'Posts'),
    table('topic', 'Topics'),
  ]),
  folder('content', 'Questions and notices', [
    { id: 'orderable-service', title: 'Services', type: 'service', kind: 'list' },
    table('question', 'Questions'),
    table('notice', 'Notices'),
  ]),
  table('event', 'Events', 'events'),
  folder('guides', 'Help', [{ id: 'g1', title: 'How to', kind: 'screen' }]),
];
setDeskModel(deskModel(DESK, { content: 'notice' }));

describe('deskModel', () => {
  it('a folder opens on its first table, or the one the site names', () => {
    const own = deskModel(DESK);
    assert.equal(own.homes.content, 'question');
    assert.equal(deskModel(DESK, { content: 'notice' }).homes.content, 'notice');
    assert.equal(own.homes.guides, undefined); // nothing to open: the folder's own list shows
  });
  it('knows every list and document, with its folder', () => {
    const flat = flatItems(deskModel(DESK));
    assert.equal(flat.length, 12);
    assert.deepEqual(flat.find((i) => i.id === 'topic')?.path, ['news', 'topic']);
    assert.equal(flat.find((i) => i.id === 'topic')?.folder?.title, 'News');
  });
  it('drops the help in brackets from a name', () => {
    assert.equal(shortTitle('Redirects (old links)'), 'Redirects');
    assert.equal(shortTitle('(All)'), '(All)');
  });
});

describe('deskGroups', () => {
  it('reads the groups after /structure/', () => {
    assert.deepEqual(deskGroups('/studio/structure/news;post;abc,view=edit'), [
      'news',
      'post',
      'abc,view=edit',
    ]);
  });
  it('bare Content has no groups', () => {
    assert.deepEqual(deskGroups('/studio/structure'), []);
    assert.deepEqual(deskGroups('/studio/structure/'), []);
  });
  it('works for a hash-routed address and a decoded one', () => {
    assert.deepEqual(deskGroups('/studio/structure/pages%3Bpage'), ['pages', 'page']);
  });
  it('is null outside Content', () => {
    assert.equal(deskGroups('/studio/home'), null);
    assert.equal(deskGroups('/studio/presentation/x'), null);
  });
});

describe('groupId', () => {
  it('drops settings, siblings and the edit marker', () => {
    assert.equal(groupId('abc,view=edit'), 'abc');
    assert.equal(groupId('abc|def'), 'abc');
    assert.equal(groupId('__edit__abc'), 'abc');
  });
});

describe('deskRedirect', () => {
  it('sends bare Content to the overview', () => {
    assert.deepEqual(deskRedirect([]), [OVERVIEW_PANE]);
  });
  it('sends a folder on its own to its main table', () => {
    assert.deepEqual(deskRedirect(['news']), ['news', 'post']);
    assert.deepEqual(deskRedirect(['pages']), ['pages', 'page']);
    assert.deepEqual(deskRedirect(['content']), ['content', 'notice']);
    assert.equal(deskRedirect(['guides']), null);
  });
  it('leaves everything else alone', () => {
    assert.equal(deskRedirect(['news', 'topic']), null);
    assert.equal(deskRedirect(['events']), null);
    assert.equal(deskRedirect(['siteSettings']), null);
    assert.equal(deskRedirect(['news,view=x']), null);
    assert.equal(deskRedirect([OVERVIEW_PANE]), null);
  });
});

describe('deskPath and sidebarTarget', () => {
  it('builds the address', () => {
    assert.equal(deskPath('/studio', ['news', 'post']), '/studio/structure/news;post');
    assert.equal(deskPath('/studio/', []), '/studio/structure');
  });
  it('opens a folder at its table, anything else as it is', () => {
    assert.equal(sidebarTarget('news'), 'news;post');
    assert.equal(sidebarTarget('events'), 'events');
  });
});

describe('backLinkFor', () => {
  it('names the table a document was opened from', () => {
    assert.deepEqual(backLinkFor(['news', 'post', 'abc'], 3), {
      label: 'Posts',
      groups: ['news', 'post'],
    });
    assert.deepEqual(backLinkFor(['content', 'notice', 'n1,view=edit'], 3), {
      label: 'Notices',
      groups: ['content', 'notice'],
    });
  });
  it('a document straight under a folder goes back to the folder', () => {
    assert.deepEqual(backLinkFor(['news', 'newsPage'], 2), {
      label: 'News',
      groups: ['news'],
    });
  });
  it('a document at the top goes back to Content', () => {
    assert.deepEqual(backLinkFor(['siteSettings'], 1), { label: 'Content', groups: [] });
  });
  it('an unknown list says Back, and a missing pane gives nothing', () => {
    assert.equal(backLinkFor(['mystery', 'x'], 2)?.label, 'Back');
    assert.equal(backLinkFor(['news'], 0), null);
    assert.equal(backLinkFor(['news'], 4), null);
  });
});

describe('a document opened by intent', () => {
  it('goes back to its own table, named for the type', () => {
    assert.deepEqual(backLinkFor(['__edit__abc,type=post'], 1), {
      label: 'Posts',
      groups: ['news', 'post'],
    });
    assert.deepEqual(backLinkFor(['__edit__abc,type=page'], 1), {
      label: 'Custom pages',
      groups: ['pages', 'page'],
    });
    assert.deepEqual(backLinkFor(['__edit__abc,type=event'], 1), {
      label: 'Events',
      groups: ['events'],
    });
    assert.equal(backLinkFor(['__edit__abc,type=notice'], 1)?.label, 'Notices');
  });
  it('falls back to the document type, then to Content', () => {
    assert.equal(backLinkFor(['__edit__abc'], 1, 'post')?.label, 'Posts');
    assert.deepEqual(backLinkFor(['__edit__abc,type=mystery'], 1), {
      label: 'Content',
      groups: [],
    });
  });
  it('reads the id and type', () => {
    assert.deepEqual(parseIntentGroup('__edit__abc,type=post,view=edit'), {
      id: 'abc',
      type: 'post',
    });
    assert.equal(parseIntentGroup('abc,type=post'), null);
    assert.deepEqual(tableForType('redirect'), ['pages', 'redirect']);
    assert.equal(tableForType('siteSettings'), null);
  });
});

describe('breadcrumbText', () => {
  it('reads as a trail', () => {
    assert.equal(
      breadcrumbText({ label: 'Posts', groups: [] }, 'Spring news'),
      'Posts / Spring news',
    );
    assert.equal(breadcrumbText(null, '  '), 'Untitled');
  });
});

// An address Content does not know goes to the overview.
import { unknownPaneRedirect } from './studio-desk-nav.ts';

describe('unknownPaneRedirect', () => {
  const types = new Set(['post', 'homePage']);
  const isType = (n: string) => types.has(n);
  it('sends an unknown first pane to the overview', () => {
    assert.deepEqual(unknownPaneRedirect(['staff'], isType), [OVERVIEW_PANE]);
    assert.deepEqual(unknownPaneRedirect(['nope', 'post'], isType), [OVERVIEW_PANE]);
  });
  it('leaves every real address alone', () => {
    assert.equal(unknownPaneRedirect([], isType), null);
    assert.equal(unknownPaneRedirect(['news', 'post'], isType), null);
    assert.equal(unknownPaneRedirect(['pages', 'redirect'], isType), null);
    assert.equal(unknownPaneRedirect(['overview'], isType), null);
    assert.equal(unknownPaneRedirect(['post'], isType), null); // a document type's own list
    assert.equal(unknownPaneRedirect(['homePage', 'homePage'], isType), null);
    assert.equal(unknownPaneRedirect(['__edit__abc,type=post'], isType), null);
    // Sanity 7 shows this while it looks for the document's list: redirecting here lost the click.
    assert.equal(unknownPaneRedirect(['__resolve__abc,type=post'], isType), null);
    assert.equal(unknownPaneRedirect(['siteSettings'], isType), null);
    assert.equal(unknownPaneRedirect(['news,view=x'], isType), null);
  });
});

describe('a drag-to-order list beside a table', () => {
  it('makes the table take links to its own type', () => {
    const stories = table('story', 'Stories');
    const people = table('person', 'People');
    const order: DeskItem = { id: 'story-order', title: 'Order', type: 'story', kind: 'screen' };
    const model = deskModel([folder('portfolio', 'Portfolio', [stories, order, people])]);
    assert.equal(hasSecondList(model, stories), true);
    assert.equal(hasSecondList(model, people), false);
  });
  it('is not a single document of the same type', () => {
    const pages = table('page', 'Pages');
    const visit: DeskItem = { id: 'visit', title: 'Visit', type: 'page', kind: 'document' };
    assert.equal(hasSecondList(deskModel([folder('p', 'Pages', [pages, visit])]), pages), false);
  });
});

describe('rowFacts', () => {
  // A builder's title, id and schemaType are methods, not words.
  const builder = (spec: { id?: string; title?: string; type?: string | { name: string } }) => ({
    id: () => builder(spec),
    title: () => builder(spec),
    schemaType: () => builder(spec),
    getId: () => spec.id,
    getTitle: () => spec.title,
    getSchemaType: () => spec.type,
  });
  it('a row with no title takes its type title, then its id', () => {
    const row = builder({ id: 'homePage', type: { name: 'homePage' } });
    assert.deepEqual(
      rowFacts(row, () => 'Home page'),
      {
        id: 'homePage',
        type: 'homePage',
        title: 'Home page',
      },
    );
    assert.equal(rowFacts(row).title, 'homePage');
  });
  it('a row with no type has none, rather than the name of the method', () => {
    assert.equal(rowFacts(builder({ id: 'guide', title: 'Guide' })).type, undefined);
  });
  it('reads the plain object a plugin returns', () => {
    assert.deepEqual(rowFacts({ id: 'a', title: 'A', schemaType: 'post' }), {
      id: 'a',
      type: 'post',
      title: 'A',
    });
  });
});
