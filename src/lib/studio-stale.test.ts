// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// The "due for a refresh" rules (src/lib/studio-stale.ts).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  dayLabel,
  defaultStaleRules,
  monthLabel,
  staleItems,
  staleQuery,
  type StaleRule,
} from './studio-stale.ts';

const NOW = Date.parse('2026-12-12T15:00:00Z');
const title = (t: string) => ({ homePage: 'Home page', announcement: 'Notice' })[t] ?? t;
const PAGES: StaleRule = { kind: 'untouched', types: ['page', 'homePage'] };
const ENDED: StaleRule = { kind: 'ended', types: ['announcement'] };
const QUIET: StaleRule = {
  kind: 'quiet',
  type: 'post',
  dateField: 'publishedAt',
  days: 92,
  name: 'Posts',
  one: 'post',
};

describe('labels', () => {
  it('add the year only when it helps', () => {
    assert.equal(monthLabel('2026-06-10T12:00:00Z', NOW, 'UTC'), 'June');
    assert.equal(monthLabel('2025-06-10T12:00:00Z', NOW, 'UTC'), 'June 2025');
    assert.equal(dayLabel('2026-12-01T17:00:00Z', NOW, 'UTC'), 'December 1');
    assert.equal(dayLabel('2025-12-01T17:00:00Z', NOW, 'UTC'), 'December 1, 2025');
  });
});

describe('default rules', () => {
  it('come from the schema: pages, and notices with a switch and an end', () => {
    assert.deepEqual(
      defaultStaleRules(
        [
          { name: 'announcement', fields: ['enabled', 'endDate'] },
          { name: 'event', fields: ['endDate'] },
        ],
        ['page'],
      ),
      [
        { kind: 'untouched', types: ['page'] },
        { kind: 'ended', types: ['announcement'] },
      ],
    );
    assert.deepEqual(defaultStaleRules([], []), []);
  });
});

describe('staleItems', () => {
  const row = (id: string, type: string, at: string, name = '') => ({ id, type, at, name });
  it('flags a page untouched for six months, by its name or its type', () => {
    const r = staleItems(
      [PAGES],
      {
        r0: [
          row('homePage', 'homePage', '2026-05-30T12:00:00Z'),
          row('p', 'page', '2026-08-01T12:00:00Z', 'Visit'),
        ],
      },
      NOW,
      title,
      'UTC',
    );
    assert.deepEqual(
      r.map((x) => [x.name, x.why]),
      [['Home page', 'Not updated since May']],
    );
  });
  it('puts an ended notice ahead of an old page', () => {
    const r = staleItems(
      [PAGES, ENDED],
      {
        r0: [row('p', 'page', '2024-01-01T12:00:00Z', 'Old')],
        r1: [row('n', 'announcement', '2026-12-01T17:00:00Z', 'Snow day')],
      },
      NOW,
      title,
      'UTC',
    );
    assert.deepEqual(
      r.map((x) => x.why),
      ['Ended December 1, still showing', 'Not updated since January 2024'],
    );
  });
  it('nudges a list that has gone quiet, and no sooner', () => {
    const at = (d: string) => staleItems([QUIET], { r0: [row('x', 'post', d)] }, NOW, title, 'UTC');
    assert.equal(at('2026-06-07')[0].why, 'No new post since June');
    assert.equal(at('2026-06-07')[0].name, 'Posts');
    assert.equal(at('2026-12-01').length, 0);
  });
  it('survives a failed or odd read', () => {
    assert.deepEqual(staleItems([PAGES], {}, NOW, title), []);
    assert.deepEqual(staleItems([PAGES], { r0: [row('x', 'page', 'soon')] }, NOW, title), []);
  });
});

describe('staleQuery', () => {
  it('asks one question per rule, published copies only', () => {
    const q = staleQuery([PAGES, ENDED, QUIET], NOW)!;
    assert.match(q, /"r0": .*"r1": .*"r2": /s);
    assert.equal(q.match(/drafts\.\*\*/g)?.length, 3);
    assert.equal(staleQuery([], NOW), null);
  });
});
