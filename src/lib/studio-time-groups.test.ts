// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// Time headings for the Inbox and the bell (src/lib/studio-time-groups.ts).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { groupByTime, timeGroup } from './studio-time-groups.ts';

const TZ = 'America/New_York';
// Sunday 13 December 2026, 3pm (20:00 UTC).
const NOW = Date.parse('2026-12-13T20:00:00Z');

describe('timeGroup', () => {
  it('puts the same calendar day under Today, even early in the morning', () => {
    assert.equal(timeGroup('2026-12-13T05:30:00Z', NOW, TZ), 'today'); // 00:30 the site's time
    assert.equal(timeGroup('2026-12-13T19:59:00Z', NOW, TZ), 'today');
  });
  it('uses calendar days in the time zone given, not 24-hour blocks', () => {
    // 23:30 on the 12th is already the 13th in UTC.
    assert.equal(timeGroup('2026-12-13T04:30:00Z', NOW, TZ), 'week');
    assert.equal(timeGroup('2026-12-13T04:30:00Z', NOW, 'UTC'), 'today');
  });
  it('puts the six days before today under Last 7 days', () => {
    assert.equal(timeGroup('2026-12-12T15:00:00Z', NOW, TZ), 'week');
    assert.equal(timeGroup('2026-12-07T15:00:00Z', NOW, TZ), 'week');
  });
  it('puts the rest of this month under Earlier this month', () => {
    assert.equal(timeGroup('2026-12-06T15:00:00Z', NOW, TZ), 'month');
    assert.equal(timeGroup('2026-12-01T15:00:00Z', NOW, TZ), 'month');
  });
  it('puts last month and before under Older', () => {
    assert.equal(timeGroup('2026-11-30T15:00:00Z', NOW, TZ), 'older');
    assert.equal(timeGroup('2025-12-13T15:00:00Z', NOW, TZ), 'older');
  });
  it('keeps a recent day from last month in Last 7 days early in a month', () => {
    const early = Date.parse('2026-12-02T20:00:00Z');
    assert.equal(timeGroup('2026-11-29T15:00:00Z', early, TZ), 'week');
  });
  it('treats a future date as today and an unreadable one as older', () => {
    assert.equal(timeGroup('2026-12-14T15:00:00Z', NOW, TZ), 'today');
    assert.equal(timeGroup('not a date', NOW, TZ), 'older');
  });
});

describe('groupByTime', () => {
  it('returns headings in order, skips empty ones and keeps row order', () => {
    const rows = [
      { id: 'a', at: '2026-12-13T18:00:00Z' },
      { id: 'b', at: '2026-11-01T15:00:00Z' },
      { id: 'c', at: '2026-12-13T16:00:00Z' },
      { id: 'd', at: '2026-12-10T15:00:00Z' },
    ];
    const groups = groupByTime(rows, (r) => r.at, NOW, TZ);
    assert.deepEqual(
      groups.map((g) => [g.label, g.items.map((r) => r.id)]),
      [
        ['Today', ['a', 'c']],
        ['Last 7 days', ['d']],
        ['Older', ['b']],
      ],
    );
  });
  it('returns nothing for no rows', () => {
    assert.deepEqual(
      groupByTime([], () => '', NOW, TZ),
      [],
    );
  });
});
