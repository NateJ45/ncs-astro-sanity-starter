// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pickFontFile } from './render-og.mjs';

test('a variable package gives its basic latin file, not latin-ext', () => {
  const files = [
    'bodoni-moda-latin-ext-opsz-normal.woff2',
    'bodoni-moda-latin-opsz-italic.woff2',
    'bodoni-moda-latin-opsz-normal.woff2',
    'bodoni-moda-math-opsz-normal.woff2',
  ];
  assert.equal(pickFontFile(files), 'bodoni-moda-latin-opsz-normal.woff2');
});

test('a static package gives the asked weight in upright latin', () => {
  const files = [
    'x-cyrillic-700-normal.woff2',
    'x-latin-400-normal.woff2',
    'x-latin-700-italic.woff2',
    'x-latin-700-normal.woff2',
    'x-latin-ext-700-normal.woff2',
  ];
  assert.equal(pickFontFile(files, '700'), 'x-latin-700-normal.woff2');
});
