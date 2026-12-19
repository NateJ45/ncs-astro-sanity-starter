// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  addressOf,
  addressProblem,
  buildableAddress,
  redirectFromProblem,
  redirectToProblem,
  tidyAddress,
} from './web-address.ts';

describe('the end of a page address', () => {
  it('takes small letters, numbers and dashes', () => {
    for (const ok of ['about', 'christmas-eve-2026', '2026', 'a--b']) {
      assert.equal(addressProblem(ok), null, ok);
    }
  });

  it('refuses the rest, and offers a better one', () => {
    for (const bad of [
      'Christmas Eve 2026',
      'Christmas_Eve_2026',
      'a/b',
      '-a',
      'café',
      '🎄',
      'a?b',
    ]) {
      assert.match(addressProblem(bad) ?? '', /\.$/, bad);
    }
    assert.match(addressProblem('Christmas Eve 2026') ?? '', /spaces.*"christmas-eve-2026"/);
    assert.match(addressProblem('🎄') ?? '', /Generate/);
  });

  it('tidies what was typed', () => {
    assert.equal(tidyAddress(" Nathan's Café & Bar "), 'nathans-cafe-bar');
    assert.equal(tidyAddress('🎄'), '');
    assert.equal(addressProblem(tidyAddress('x '.repeat(90))), null);
  });

  it('knows which addresses a page can be built at', () => {
    for (const ok of ['about', 'Christmas_Eve_2026', 'Christmas Eve 2026', '🎄', "o'brien"]) {
      assert.equal(buildableAddress(ok), true, ok);
    }
    const bad = [
      'a/b',
      '50%',
      'what?',
      '#1',
      '..',
      '[slug]',
      'x'.repeat(300),
      ' a',
      'cafe\u0301',
      '',
      undefined,
    ];
    for (const b of bad) assert.equal(buildableAddress(b), false, String(b));
  });

  it('reads a slug field in either shape', () => {
    assert.equal(addressOf({ current: 'a' }), 'a');
    assert.equal(addressOf('a'), 'a');
    assert.equal(addressOf(undefined), '');
  });
});

describe('a redirect', () => {
  it('takes the addresses people really have', () => {
    for (const ok of [
      '/old-page',
      '/post/Christmas_Eve_2026',
      '/index.htm',
      '/a/b/?x=1',
      '/old/*',
    ]) {
      assert.equal(redirectFromProblem(ok), null, ok);
    }
    for (const ok of ['/contact', '/visit#map', 'https://example.org/a?b=1', '/']) {
      assert.equal(redirectToProblem(ok, '/old'), null, ok);
    }
  });

  it('refuses what would break a deploy or hide the home page', () => {
    const from = [
      undefined,
      '',
      'old',
      '//x',
      '/Christmas Eve 2026',
      '/[slug]',
      '/50%',
      '/',
      '/?p=12',
    ];
    for (const bad of from) assert.ok(redirectFromProblem(bad), String(bad));
    const to = [
      undefined,
      '',
      'contact',
      '/a b',
      'http://example.org',
      'https://',
      'mailto:x',
      '//x',
    ];
    for (const bad of to) assert.ok(redirectToProblem(bad, '/old'), String(bad));
  });

  it('refuses a redirect to itself', () => {
    assert.ok(redirectToProblem('/a/', '/a'));
    assert.ok(redirectToProblem('/a#top', '/a'));
  });
});
