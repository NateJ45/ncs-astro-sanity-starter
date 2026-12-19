// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Tests for section-lists.ts. Run: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  offeredSections,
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
