// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  deriveEditorLayout,
  isWideEnough,
  planEditorLayout,
  type EditorLayoutConfig,
} from './editor-layout.ts';

const postLike: EditorLayoutConfig = {
  web: ['slug'],
  image: ['picture'],
  organize: ['date', 'series', 'category'],
};

test('fields go to their cards, the rest stay left in schema order', () => {
  const plan = planEditorLayout(
    ['title', 'date', 'category', 'series', 'summary', 'slug', 'videoUrl', 'picture'],
    postLike,
  );
  assert.deepEqual(plan.main, ['title', 'summary', 'videoUrl']);
  assert.deepEqual(plan.side, [
    { card: 'status', fields: [] },
    { card: 'web', fields: ['slug'] },
    { card: 'image', fields: ['picture'] },
    { card: 'organize', fields: ['date', 'series', 'category'] },
  ]);
  assert.equal(plan.twoColumn, true);
});

test('cards follow the config order, not the schema order', () => {
  const plan = planEditorLayout(['category', 'series', 'date', 'title'], postLike);
  assert.deepEqual(plan.side.find((c) => c.card === 'organize')?.fields, [
    'date',
    'series',
    'category',
  ]);
});

test('a card with none of its fields showing is left out, except Status', () => {
  const plan = planEditorLayout(['title', 'slug'], postLike);
  assert.deepEqual(
    plan.side.map((c) => c.card),
    ['status', 'web'],
  );
});

test('a tab of only right-column fields stays one column', () => {
  const plan = planEditorLayout(['seoTitle', 'seoDescription'], {
    google: ['seoTitle', 'seoDescription'],
  });
  assert.deepEqual(plan.main, []);
  assert.equal(plan.twoColumn, false);
});

test('a tab of only writing stays one column', () => {
  const plan = planEditorLayout(['repeats', 'weekdays', 'every'], postLike);
  assert.deepEqual(plan.main, ['repeats', 'weekdays', 'every']);
  assert.equal(plan.twoColumn, false);
});

test('Status fields alone are enough for two columns', () => {
  const plan = planEditorLayout(['message', 'publishAt'], { status: ['publishAt'] });
  assert.equal(plan.twoColumn, true);
  assert.deepEqual(plan.side, [{ card: 'status', fields: ['publishAt'] }]);
});

test('a field named in two cards is drawn once, in the first', () => {
  const plan = planEditorLayout(['title', 'start'], {
    status: ['start'],
    organize: ['start'],
  });
  assert.deepEqual(plan.side, [{ card: 'status', fields: ['start'] }]);
});

test('no mapping at all keeps everything left', () => {
  const plan = planEditorLayout(['title', 'body'], {});
  assert.deepEqual(plan.main, ['title', 'body']);
  assert.equal(plan.twoColumn, false);
});

test('two columns need a pane of about 1000px', () => {
  assert.equal(isWideEnough(999), false);
  assert.equal(isWideEnough(1000), true);
});

test('a layout is worked out from the field names', () => {
  const names = ['title', 'slug', 'body', 'excerpt', 'coverImage', 'publishAt', 'seoTitle'];
  const got = deriveEditorLayout(names);
  assert.deepEqual(got?.cards.web, ['slug']);
  assert.deepEqual(got?.cards.google, ['seoTitle']);
  assert.equal(got?.publishAtField, 'publishAt');
  assert.ok(
    !Object.values(got?.cards ?? {})
      .flat()
      .includes('body'),
  );
});

test('a small type, or one with nothing for the side, keeps one column', () => {
  assert.equal(deriveEditorLayout(['title', 'slug']), null);
  assert.equal(deriveEditorLayout(['one', 'two', 'three', 'four']), null);
});

test('a field the site places itself is never drawn twice', () => {
  const got = deriveEditorLayout(['title', 'slug', 'body', 'seoTitle'], {
    cards: { organize: ['slug'] },
  });
  const all = Object.values(got?.cards ?? {}).flat();
  assert.equal(all.filter((n) => n === 'slug').length, 1);
});
