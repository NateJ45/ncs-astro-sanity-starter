// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { addressRules } from './studio-checkup-addresses.ts';
import { runCheckup, withoutIgnored, type CheckupContext, type Doc } from './studio-checkup.ts';

const rules = addressRules({ routes: { page: (s) => `/${s}` }, reserved: new Set(['contact']) });
const run = (published: Doc[]) => {
  const ctx = {
    docs: published,
    allPublished: published,
    published,
    drafts: [],
    reports: [],
    now: Date.parse('2026-12-19T12:00:00Z'),
    nameOf: (d: Doc) => String(d.title ?? d._id),
    typeTitle: (t: string) => t,
  } as CheckupContext;
  return Object.fromEntries(rules.map((r) => [r.id, r.run(ctx)]));
};
const page = (slug: string, more = {}): Doc => ({
  _id: `p-${slug}`,
  _type: 'page',
  title: slug,
  slug: { current: slug },
  ...more,
});
const redirect = (from: string, to: string): Doc => ({
  _id: `r${from}`,
  _type: 'redirect',
  from,
  to,
});
const short = (address: string, more = {}): Doc => ({
  _id: `s-${address}`,
  _type: 'shortLink',
  address,
  linkKind: 'url',
  url: 'https://e.org',
  ...more,
});

describe('addressRules', () => {
  it('says nothing about a site with nothing wrong', () => {
    const all = run([
      page('a'),
      redirect('/old', '/a'),
      short('spring'),
      short('gone', { expires: '2026-01-01' }),
    ]);
    assert.deepEqual(Object.values(all), [null, null, null, null]);
  });

  it('names the redirect that stopped a site, and why', () => {
    const f = run([redirect('/post/Christmas Eve 2026', '/b'), redirect('/ok', '/c')])[
      'redirect-left-out'
    ];
    assert.equal(f?.items?.length, 1);
    assert.match(f?.detail ?? '', /Christmas Eve 2026.*space/);
  });

  it('finds a redirect over a live page, and a circle', () => {
    assert.ok(run([page('a'), redirect('/a/', '/b')])['redirect-left-out']);
    const f = run([redirect('/a', '/b'), redirect('/b', '/a'), redirect('/z', '/a')]);
    assert.equal(f['redirect-left-out']?.items?.length, 2);
  });

  it('still finds an idle redirect on a site whose Checkup skips redirects (card 248)', () => {
    const all = [page('a'), redirect('/a/', '/b')];
    const { docs, allPublished } = withoutIgnored(all, new Set(['redirect']));
    const found = runCheckup(docs, rules, {
      nameOf: (d) => d._id,
      typeTitle: (t) => t,
      allPublished,
    });
    assert.deepEqual(
      found.map((x) => x.id),
      ['redirect-left-out'],
    );
  });

  it('finds a short link the build leaves out', () => {
    const f = run([short('contact'), short('plain', { url: 'http://e.org' }), short('fine')]);
    assert.equal(f['short-link-left-out']?.items?.length, 2);
  });

  it('finds a page the build leaves out, and says so once', () => {
    const f = run([page('50% off')]);
    assert.match(f['address-not-built']?.detail ?? '', /50-off/);
    assert.equal(f['untidy-address'], null);
  });

  it('mentions an untidy page address, not an archived one', () => {
    const f = run([page('Christmas_Eve_2026'), page('Old One', { archived: true })]);
    assert.equal(f['untidy-address']?.items?.length, 1);
  });
});
