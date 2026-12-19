// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Tests for section-lists.ts. Run: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  listMax,
  offeredSections,
  pasteRefusal,
  sectionListTest,
  sectionTypeNames,
  type ListField,
} from './section-lists.ts';

const list = (name: string, ...of: string[]): ListField => ({
  name,
  type: 'array',
  of: of.map((type) => ({ type })),
});
const page = { fields: [list('pageBuilder', 'heroSection', 'quoteSection')] };

test('a list that takes a ...Section type is a sections list', () => {
  const is = sectionListTest([page]);
  assert.ok(is(page.fields[0]));
  assert.ok(!is(list('tags', 'string')));
  assert.ok(!is({ name: 'title', type: 'string' }));
});

test('the same field on another page counts, whatever its blocks are called', () => {
  const about = list('pageBuilder', 'aboutIntro', 'aboutTeam');
  assert.ok(sectionListTest([page, { fields: [about] }])(about));
  assert.ok(!sectionListTest([{ fields: [about] }])(about), 'nothing to go by');
  assert.ok(sectionListTest([{ fields: [about] }], ['pageBuilder'])(about), 'the site names it');
});

test('a same-named list of something else is left alone', () => {
  const is = sectionListTest([page]);
  for (const other of ['block', 'object', 'reference', 'image'])
    assert.ok(!is(list('pageBuilder', 'aboutIntro', other)), other);
  assert.ok(!is({ name: 'pageBuilder', type: 'array', of: [] }));
});

test('a block in a sections list is a section type, whatever it is called', () => {
  const about = {
    name: 'aboutPage',
    type: 'document',
    fields: [list('pageBuilder', 'aboutIntro')],
  };
  const loose = { name: 'mapSection', type: 'object', fields: [] };
  assert.deepEqual([...sectionTypeNames([page, about, loose])].sort(), [
    'aboutIntro',
    'heroSection',
    'mapSection',
    'quoteSection',
  ]);
});

test("the site's limit cuts the offer and never adds to it", () => {
  const all = ['heroSection', 'quoteSection', 'mapSection'];
  const at = { type: 'page', id: 'x', slug: 'visit', list: 'pageBuilder', present: ['mapSection'] };
  assert.deepEqual(offeredSections(all, at), all);
  assert.deepEqual(
    offeredSections(all, at, () => undefined),
    all,
  );
  assert.deepEqual(
    offeredSections(all, at, (p) => (p.slug === 'visit' ? ['quoteSection', 'notHere'] : undefined)),
    ['quoteSection'],
  );
  assert.deepEqual(
    offeredSections(all, at, () => []),
    [],
  );
});

test("a list's maximum comes from its schema", () => {
  const rule = (flag: string, constraint: unknown) => ({ _rules: [{ flag, constraint }] });
  assert.equal(listMax({ validation: [rule('min', 1), rule('max', 12)] }), 12);
  assert.equal(listMax({ validation: rule('max', 3) }), 3);
  for (const none of [undefined, {}, { validation: () => null }, { validation: [rule('min', 1)] }])
    assert.equal(listMax(none), undefined);
});

test('a paste follows the limit', () => {
  const to = { list: 'pageBuilder', allowed: ['quoteSection'], present: ['mapSection'], max: 2 };
  const add = (...types: string[]) => [
    { type: 'setIfMissing', path: ['pageBuilder'], value: [] },
    {
      type: 'insert',
      path: ['pageBuilder[-1]'],
      position: 'after',
      items: types.map((_type) => ({ _type })),
    },
  ];
  assert.equal(pasteRefusal(add('quoteSection'), to), null);
  assert.deepEqual(pasteRefusal(add('mapSection'), to), { types: ['mapSection'] });
  assert.deepEqual(pasteRefusal(add('quoteSection', 'quoteSection'), to), { full: 2 });
  assert.equal(pasteRefusal(add('mapSection'), { ...to, list: 'other' }), null);
});

test('pasting a whole list or page may keep what is already there', () => {
  const to = { list: 'pageBuilder', allowed: ['quoteSection'], present: ['mapSection'] };
  const value = [{ _type: 'mapSection' }, { _type: 'quoteSection' }];
  assert.equal(pasteRefusal([{ type: 'set', path: ['pageBuilder'], value }], to), null);
  assert.equal(pasteRefusal([{ type: 'set', path: [], value: { pageBuilder: value } }], to), null);
  const hero = [{ _type: 'heroSection' }];
  assert.deepEqual(pasteRefusal([{ type: 'set', path: [], value: { pageBuilder: hero } }], to), {
    types: ['heroSection'],
  });
  // A paste inside one section is not ours to judge.
  const inside = { type: 'set', path: ['pageBuilder', { _key: 'a' }, 'title'], value: 'x' };
  assert.equal(pasteRefusal([inside], to), null);
});
