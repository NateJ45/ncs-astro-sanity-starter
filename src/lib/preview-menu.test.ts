// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { setPageInMenu, type PageOpsClient } from '../sanity/pageOps.ts';
import {
  bareAddress,
  menuControl,
  menuPaths,
  readTopMenu,
  type RawMenuSettings,
} from './preview-menu.ts';

const published: RawMenuSettings = {
  _id: 'siteSettings',
  navItems: [
    { _key: 'a', internalPage: { _ref: 'about' } },
    { _key: 'g', links: [{ _key: 'h', internalPage: { _ref: 'history' } }] },
  ],
};
const page = (id: string, switchedOn = false) => ({ id, switchedOn });

describe('the top menu, read for the page list', () => {
  it('finds a page at the top level and inside a dropdown', () => {
    const m = readTopMenu([published]);
    assert.equal(m.count, 2);
    assert.deepEqual(m.paths.get('about'), ['navItems[_key=="a"]']);
    assert.deepEqual(m.paths.get('history'), ['navItems[_key=="g"].links[_key=="h"]']);
  });
  it('reads the draft when there is one, whichever comes first', () => {
    const draft = { _id: 'drafts.siteSettings', navItems: [] };
    assert.equal(readTopMenu([published, draft]).count, 0);
    assert.equal(readTopMenu([]).count, 0);
  });
});

describe('a link somebody typed', () => {
  const typed: RawMenuSettings = {
    _id: 'siteSettings',
    navItems: [
      { _key: 'a', href: '/about/' },
      { _key: 'g', links: [{ _key: 'h', href: '/history#start' }] },
      { _key: 'x', href: 'https://example.org/about' },
      { _key: 'p', href: '/about', internalPage: { _ref: 'other' } },
    ],
  };
  it('counts as in the menu, and can be taken out', () => {
    const m = readTopMenu([typed]);
    const about = { id: 'p1', switchedOn: false, address: '/about' };
    assert.deepEqual(menuControl('list', m, about, 9), { inMenu: true });
    assert.deepEqual(menuPaths(m, about), ['navItems[_key=="a"]']);
    assert.deepEqual(menuPaths(m, { id: 'p2', address: '/history/' }), [
      'navItems[_key=="g"].links[_key=="h"]',
    ]);
    assert.deepEqual(menuPaths(m, { id: 'p3' }), []);
  });
  it('reads one page the same way however it is written', () => {
    assert.equal(bareAddress(' /about/?a=1#b '), '/about');
    assert.equal(bareAddress('/'), '/');
    for (const no of ['//cdn.x/y', 'about', 'https://a.b/c', '', null])
      assert.equal(bareAddress(no), null);
  });
});

describe('what the row offers', () => {
  it('never adds one link to an empty list, which would replace the built-in menu', () => {
    const c = menuControl('list', readTopMenu([]), page('p'), 6);
    assert.equal(c.inMenu, false);
    assert.match(c.blocked ?? '', /built-in menu/);
  });
  it('says when the menu is full, but still lets a page be taken out', () => {
    const m = readTopMenu([published]);
    assert.match(menuControl('list', m, page('p'), 2).blocked ?? '', /full \(2 items\)/);
    assert.deepEqual(menuControl('list', m, page('about'), 2), { inMenu: true });
    assert.deepEqual(menuControl('list', m, page('p'), 6), { inMenu: false });
  });
  it('counts the switch only where the site reads it', () => {
    const m = readTopMenu([published]);
    assert.equal(menuControl('switch', m, page('p', true), 6).inMenu, true);
    assert.equal(menuControl('switch', m, page('about'), 6).inMenu, true);
    assert.equal(menuControl('list', m, page('p', true), 6).inMenu, false);
  });
});

/** Just enough of the Sanity client to hold a few documents and record what is written. */
function fakeClient(start: Record<string, Record<string, unknown>>) {
  const docs = structuredClone(start);
  const writes: { id: string; verb: string; value: unknown }[] = [];
  const client = {
    fetch: async (query: string, { id }: { id: string }) =>
      query.endsWith('._id') ? (docs[id] ? [id] : []) : (docs[id] ?? null),
    createIfNotExists: async (d: { _id: string }) => ((docs[d._id] ??= d), d),
    patch: (id: string) => {
      assert.ok(docs[id], `no ${id} to patch`);
      const p: Record<string, unknown> = { commit: async () => undefined };
      for (const verb of ['set', 'unset', 'setIfMissing', 'append'])
        p[verb] = (...value: unknown[]) => (writes.push({ id, verb, value }), p);
      return p;
    },
  };
  return { client: client as unknown as PageOpsClient, docs, writes };
}

describe('changing the menu', () => {
  const visit = { id: 'p1', label: 'Visit us', switchedOn: false };
  const start = {
    p1: { _id: 'p1', _rev: 'x', title: 'Visit us' },
    siteSettings: { _id: 'siteSettings', navItems: [] },
  };
  it('writes only drafts, made from the published copy', async () => {
    const f = fakeClient(start);
    assert.deepEqual(await setPageInMenu(f.client, visit, true, 'switch'), ['page']);
    assert.deepEqual(f.writes, [{ id: 'drafts.p1', verb: 'set', value: [{ addToMainNav: true }] }]);
    assert.equal(f.docs['drafts.p1'].title, 'Visit us');
    assert.equal('_rev' in f.docs['drafts.p1'], false);
  });
  it('adds an entry that points at the page', async () => {
    const f = fakeClient(start);
    assert.deepEqual(await setPageInMenu(f.client, visit, true, 'list'), ['settings']);
    const added = f.writes.find((w) => w.verb === 'append');
    assert.equal(added?.id, 'drafts.siteSettings');
    assert.match(JSON.stringify(added?.value), /"label":"Visit us".*"_ref":"p1"/);
  });
  it('takes a page out of both places, and touches nothing it is not in', async () => {
    const f = fakeClient(start);
    const on = { ...visit, switchedOn: true };
    assert.deepEqual(await setPageInMenu(f.client, on, false, 'switch', ['navItems[0]']), [
      'page',
      'settings',
    ]);
    const g = fakeClient(start);
    assert.deepEqual(await setPageInMenu(g.client, visit, false, 'list', ['navItems[0]']), [
      'settings',
    ]);
    assert.deepEqual(g.writes, [
      { id: 'drafts.siteSettings', verb: 'unset', value: [['navItems[0]']] },
    ]);
  });
});
