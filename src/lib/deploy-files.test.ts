// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cleanHeaders, cleanRedirects, LIMITS } from './deploy-files.ts';

const left = (text: string, isPage?: (p: string) => boolean) => cleanRedirects(text, isPage).text;

describe('cleanRedirects', () => {
  it('leaves a good file exactly as it was', () => {
    const text =
      '# note\n\n/a /b 301\n/a/ /b 301\n/x https://e.org/y?z=1#w\n/trailing /trailing/ 301\n/old/* /new/:splat 301\n';
    assert.deepEqual(cleanRedirects(text), { text, removed: [] });
  });

  it('takes out the line that stopped a whole site', () => {
    const text = '/a /b 301\n/post/Christmas Eve 2026/ /post/Christmas_Eve_2026 301\n/c /d 301';
    const { text: out, removed } = cleanRedirects(text);
    assert.equal(out, '/a /b 301\n/c /d 301');
    assert.equal(removed[0].line, 2);
    assert.match(removed[0].why, /space/);
  });

  it('takes out what Cloudflare refuses', () => {
    for (const bad of [
      '/only',
      '/a /b 418',
      '/a http://e.org',
      '/a mailto:x',
      'https://e.org /b',
      '/a https://e.org 200',
      '/a/ /index.html',
      `/a /${'b'.repeat(LIMITS.redirectLine)}`,
    ]) {
      assert.equal(left(bad), '', bad);
    }
  });

  it('keeps the first of two rules for one address', () => {
    assert.equal(left('/é /b\n/%C3%A9 /c'), '/é /b');
  });

  it('breaks a loop, keeping the rule that does not hide a page', () => {
    assert.equal(left('/a/ /b 301\n/b/ /a 301'), '/a/ /b 301');
    assert.equal(left('/a/ /b 301\n/b/ /c 301\n/c/ /a?x=1 301'), '/a/ /b 301\n/b/ /c 301');
    assert.equal(
      left('/a/ /b/ 301\n/b/ /a/ 301', (p) => p === '/a/'),
      '/b/ /a/ 301',
    );
    assert.equal(left('/a/ /a 301'), '');
  });

  it('follows a chain without calling it a loop', () => {
    const text = '/a/ /b 301\n/b/ /c 301\n/z/ /b 301';
    assert.equal(left(text), text);
  });

  it('stays inside the limits', () => {
    const many = Array.from({ length: 2010 }, (_, i) => `/r${i} /x 301`);
    assert.equal(cleanRedirects(many.join('\n')).removed.length, 10);
    // A pattern rule first would make every rule after it count against the 100.
    const mixed = cleanRedirects(['/s/* /t', ...many.slice(0, 300)].join('\n'));
    assert.equal(mixed.removed.length, 0);
  });
});

describe('cleanHeaders', () => {
  it('leaves a good file exactly as it was', () => {
    const text = '# c\n/*\n  X-A: b\n  ! X-B\n\nhttps://x.example.com/*\n  X-Robots-Tag: noindex\n';
    assert.deepEqual(cleanHeaders(text), { text, removed: [] });
  });

  it('takes out a line that is too long, and nothing else', () => {
    const text = `/*\n  X-A: b\n  X-Long: ${'c'.repeat(LIMITS.headerLine)}\n  X-D: e`;
    assert.equal(cleanHeaders(text).text, '/*\n  X-A: b\n  X-D: e');
  });

  it('takes out a bad address with its headers', () => {
    assert.equal(cleanHeaders('/a b\n  X-A: b\n/c\n  X-D: e').text, '/c\n  X-D: e');
    assert.equal(cleanHeaders('/*/*\n  X-A: b\n/c\n  no value\n  X-D: e').text, '/c\n  X-D: e');
  });
});
