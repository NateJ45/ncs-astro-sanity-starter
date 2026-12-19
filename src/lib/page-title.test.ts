// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { firstText, pageTitle } from './page-title.ts';

test('an entry with no title gets the site name, and never throws', () => {
  for (const nothing of [null, undefined, '', '   ', 7, {}, []]) {
    assert.deepEqual(pageTitle(nothing, 'Acme'), { clean: 'Acme', full: 'Acme' });
  }
  assert.deepEqual(pageTitle(' — Acme', 'Acme'), { clean: 'Acme', full: 'Acme' });
});

test('a title carries the site name once', () => {
  assert.deepEqual(pageTitle('About', 'Acme'), { clean: 'About', full: 'About — Acme' });
  assert.deepEqual(pageTitle('About — Acme', 'Acme'), { clean: 'About', full: 'About — Acme' });
  assert.equal(pageTitle('Inside ACME today', 'Acme').full, 'Inside ACME today');
});

test('a site that joins with a bar keeps its bar', () => {
  assert.equal(pageTitle('About', 'Acme', '|').full, 'About | Acme');
  assert.equal(pageTitle('About — Acme', 'Acme', '|').full, 'About | Acme');
  assert.equal(pageTitle(null, 'Acme', '|').full, 'Acme');
});

test('firstText skips an emptied box', () => {
  assert.equal(firstText(null, '', '  ', 'Real'), 'Real');
  assert.equal(firstText('', undefined), undefined);
});

test('BaseLayout builds its title here, not from the raw value', () => {
  const layout = readFileSync(new URL('../layouts/BaseLayout.astro', import.meta.url), 'utf8');
  assert.match(layout, /pageTitle\(/);
  assert.doesNotMatch(layout, /\btitle\.(endsWith|slice|toLowerCase|includes|trim)\(/);
});
