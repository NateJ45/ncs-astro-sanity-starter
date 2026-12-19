// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// "Ready to publish" checklist (src/lib/studio-ready.ts): each type gets only the checks its
// fields allow, each open item points at a field, and the pure rules agree with the Checkup.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { genericRules } from './studio-checkup.ts';
import {
  deriveReadyRules,
  GOOGLE_SUMMARY_MAX,
  hasStarted,
  linkIsFine,
  openCount,
  readyItems,
  setAltExempt,
  toDoWords,
  type ReadyItem,
} from './studio-ready.ts';

const byId = (items: ReadyItem[], id: string) => items.find((i) => i.id === id);
const img = (alt?: string) => ({
  _type: 'image',
  asset: { _type: 'reference', _ref: 'image-abc-10x10-png' },
  ...(alt === undefined ? {} : { alt }),
});
const block = (text: string, href?: string) => ({
  _type: 'block',
  _key: 'b1',
  children: [{ _type: 'span', _key: 's1', text, marks: href ? ['m1'] : [] }],
  markDefs: href ? [{ _type: 'link', _key: 'm1', href }] : [],
});

const RULES = {
  page: deriveReadyRules(['title', 'slug', 'hideFromSearch', 'seoDescription'], 'page'),
  post: deriveReadyRules(['title', 'slug', 'excerpt', 'seoDescription'], 'post'),
  event: deriveReadyRules(['title', 'slug', 'start', 'end'], 'event'),
  notice: deriveReadyRules(['internalTitle', 'message', 'endDate', 'enabled'], 'notice'),
};
const check = (type: keyof typeof RULES, doc: Record<string, unknown> | null) =>
  readyItems(RULES[type], doc);

describe('which types are covered', () => {
  it('covers pages and notices, and nothing else', () => {
    assert.deepEqual(
      RULES.page.map((r) => r.field),
      ['title', 'slug', 'seoDescription'],
    );
    assert.deepEqual(
      RULES.notice.map((r) => r.field),
      ['internalTitle', 'message', 'endDate'],
    );
    assert.deepEqual(deriveReadyRules(['title', 'photo'], 'person'), []);
    assert.deepEqual(readyItems([], { title: 'x' }), []);
    assert.deepEqual(check('page', null), []);
  });
  it('uses the words a site gives a rule', () => {
    const [item] = readyItems([{ field: 'venue', kind: 'filled', todo: 'Say where it is' }], {});
    assert.equal(item.title, 'Say where it is');
    assert.deepEqual(item.path, ['venue']);
  });
  it('counts a reference, a list and a number as filled', () => {
    const rule = [{ field: 'x', kind: 'filled' as const }];
    const done = (x: unknown) => readyItems(rule, { x })[0].done;
    assert.deepEqual([{ _ref: 'a' }, ['a'], 0, [], '  ', null].map(done), [
      true,
      true,
      true,
      false,
      false,
      false,
    ]);
  });
});

describe('custom page', () => {
  it('asks for title, address and Google description', () => {
    const items = check('page', {});
    assert.equal(byId(items, 'title')?.done, false);
    assert.equal(byId(items, 'slug')?.done, false);
    assert.equal(byId(items, 'google')?.done, false);
    assert.deepEqual(byId(items, 'slug')?.path, ['slug']);
  });
  it('is all clear when everything is in', () => {
    const items = check('page', {
      title: 'Youth',
      slug: { current: 'youth' },
      seoDescription: 'Where students meet on Wednesday nights.',
    });
    assert.equal(openCount(items), 0);
    assert.equal(toDoWords(items), null);
  });
  it('skips the Google item when the page is hidden from search', () => {
    const items = check('page', { title: 'x', slug: { current: 'x' }, hideFromSearch: true });
    assert.equal(byId(items, 'google'), undefined);
  });
  it('flags a description over the limit with its length', () => {
    const items = check('page', { seoDescription: 'a'.repeat(GOOGLE_SUMMARY_MAX + 1) });
    const g = byId(items, 'google')!;
    assert.equal(g.done, false);
    assert.match(g.detail, /161 characters/);
    assert.equal(
      check('page', { seoDescription: 'a'.repeat(GOOGLE_SUMMARY_MAX) }).find(
        (i) => i.id === 'google',
      )?.done,
      true,
    );
  });
});

describe('post', () => {
  it('falls back to the excerpt when there is no Google description', () => {
    const items = check('post', {
      title: 't',
      slug: { current: 't' },
      excerpt: 'Short.',
    });
    assert.deepEqual(byId(items, 'google')?.path, ['excerpt']);
    assert.equal(byId(items, 'google')?.done, true);
  });
  it('prefers the Google description when set', () => {
    const items = check('post', { seoDescription: 'Own words.', excerpt: 'x' });
    assert.deepEqual(byId(items, 'google')?.path, ['seoDescription']);
  });
});

describe('event', () => {
  it('needs a start', () => {
    const none = check('event', { title: 'Fest', slug: { current: 'fest' } });
    assert.equal(byId(none, 'start')?.done, false);
    const ok = check('event', {
      title: 'Fest',
      slug: { current: 'fest' },
      start: '2026-12-20T18:00:00Z',
    });
    assert.equal(openCount(ok), 0);
  });
});

describe('notice', () => {
  it('wants a day to come down', () => {
    const items = check('notice', { internalTitle: 'Snow', message: 'No class.' });
    assert.equal(byId(items, 'endDate')?.done, false);
    const ok = check('notice', {
      internalTitle: 'Snow',
      message: 'No class.',
      endDate: '2026-12-30T00:00:00Z',
    });
    assert.equal(openCount(ok), 0);
  });
});

describe('pictures', () => {
  it('points at the alt box of the first picture with no words', () => {
    const items = check('event', {
      image: img('A hall'),
      pageBuilder: [{ _type: 'x', _key: 'k1', photo: img() }],
    });
    const p = byId(items, 'pictures')!;
    assert.equal(p.done, false);
    assert.deepEqual(p.path, ['pageBuilder', { _key: 'k1' }, 'photo', 'alt']);
  });
  it('lets a logo go without words, like the Checkup', () => {
    const items = check('page', { logo: img() });
    assert.equal(byId(items, 'pictures')?.done, true);
  });
  it('counts them', () => {
    const items = check('page', { a: img(), b: img(' ') });
    assert.match(byId(items, 'pictures')!.title, /^2 pictures/);
  });
});

describe('leftover placeholder text', () => {
  it('finds it in a plain field and in a block, and points at the block', () => {
    const plain = check('page', { title: '[Placeholder: name]' });
    assert.deepEqual(byId(plain, 'placeholders')?.path, ['title']);
    const rich = check('page', {
      pageBuilder: [{ _type: 'section', _key: 'k9', body: [block('Call [Your phone number]')] }],
    });
    assert.deepEqual(byId(rich, 'placeholders')?.path, [
      'pageBuilder',
      { _key: 'k9' },
      'body',
      { _key: 'b1' },
    ]);
  });
  it('is quiet about ordinary brackets', () => {
    assert.equal(byId(check('page', { title: 'Hello [1]' }), 'placeholders')?.done, true);
  });
});

describe('links', () => {
  it('accepts full addresses, mail, phone, anchors, tokens and slashed internal paths', () => {
    for (const ok of [
      'https://a.org',
      'http://a.org/x',
      'mailto:a@b.org',
      'tel:+15135550100',
      '#top',
      '{booking}',
      '/about/',
      '/events/?x=1',
      '/files/a.pdf',
      '/studio',
    ])
      assert.ok(linkIsFine(ok), ok);
  });
  it('flags internal paths with no slash and bare web addresses', () => {
    for (const bad of ['/about', 'about/', 'www.example.org', 'example.org', '//cdn.x/y'])
      assert.equal(linkIsFine(bad), false, bad);
  });
  it('points at the block holding a bad link, and also checks button addresses', () => {
    const items = check('page', {
      pageBuilder: [{ _type: 's', _key: 'k2', body: [block('Read', '/about')] }],
    });
    const l = byId(items, 'links')!;
    assert.equal(l.done, false);
    assert.deepEqual(l.path, ['pageBuilder', { _key: 'k2' }, 'body', { _key: 'b1' }]);
    const cta = check('page', {
      pageBuilder: [{ _key: 'k3', link: { externalUrl: 'example.org' } }],
    });
    assert.equal(byId(cta, 'links')?.done, false);
  });
});

describe('pictures that need no description', () => {
  it('are the ones the site tells its Checkup about', () => {
    const doc = { title: 'A', photo: img() };
    assert.equal(byId(check('page', doc), 'pictures')?.done, false);
    genericRules({ altExemptFields: ['logo', 'photo'] });
    assert.equal(byId(check('page', doc), 'pictures')?.done, true);
    setAltExempt();
    assert.equal(byId(check('page', doc), 'pictures')?.done, false);
  });
});

describe('small helpers', () => {
  it('hasStarted ignores system keys', () => {
    assert.equal(hasStarted({ _id: 'x', _type: 'page' }), false);
    assert.equal(hasStarted({ _id: 'x', title: 'a' }), true);
    assert.equal(hasStarted(null), false);
  });
  it('says N to do', () => {
    assert.equal(toDoWords(check('page', {})), '3 to do');
  });
});
