// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previewFieldKey } from './studio-phone-preview.ts';

const Q = '?preview=https%3A//example.org/preview/';

test('a tap on the page names the document and the field', () => {
  assert.equal(
    previewFieldKey('#/presentation/homePage/homePage/pageBuilder[_key==%22home-hero%22]' + Q),
    'homePage/homePage/pageBuilder[_key==%22home-hero%22]',
  );
  assert.equal(
    previewFieldKey('#/presentation/siteSettings/siteSettings/title' + Q),
    'siteSettings/siteSettings/title',
  );
});

test('opening a page, or another tool, names no field', () => {
  assert.equal(previewFieldKey('#/presentation/homePage/homePage' + Q), null);
  assert.equal(previewFieldKey('#/presentation' + Q), null);
  assert.equal(previewFieldKey('#/presentation'), null);
  assert.equal(previewFieldKey('#/structure/posts;abc'), null);
  assert.equal(previewFieldKey(''), null);
});
