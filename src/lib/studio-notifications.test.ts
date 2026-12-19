// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// Studio notification rules (src/lib/studio-notifications.ts): merge, sort, dedupe, unread.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  badgeText,
  bellLabel,
  buildNotifications,
  groupByDay,
  isUnread,
  markAllRead,
  markRead,
  MAX_NOTES,
  newFirstSeen,
  parseSeen,
  pruneFirstSeen,
  shortAgo,
  unreadCount,
} from './studio-notifications.ts';

const NOW = Date.parse('2026-12-13T15:00:00');
const iso = (hoursAgo: number) => new Date(NOW - hoursAgo * 3_600_000).toISOString();

describe('buildNotifications', () => {
  it('says nothing when every source is off or empty', () => {
    assert.deepEqual(buildNotifications({ now: NOW }), []);
    assert.deepEqual(
      buildNotifications({
        now: NOW,
        deploy: null,
        messages: [],
        rsvps: [],
        site: { orders: null, reviews: [] },
      }),
      [],
    );
  });

  it('reports a failed, a running and a recent successful update', () => {
    const failed = buildNotifications({
      now: NOW,
      deploy: { configured: true, state: 'failed', at: iso(1) },
    });
    assert.equal(failed[0].title, 'The website update did not go through');
    assert.equal(failed[0].urgent, true);
    const running = buildNotifications({
      now: NOW,
      deploy: { configured: true, state: 'running', at: iso(0.1) },
    });
    assert.equal(running[0].title, 'The website is going live');
    const ok = buildNotifications({
      now: NOW,
      deploy: { configured: true, state: 'ok', at: iso(2) },
    });
    assert.equal(ok[0].title, 'The website is live with your changes');
  });

  it('drops an old successful update, an unknown state and an unconfigured route', () => {
    for (const deploy of [
      { configured: true, state: 'ok' as const, at: iso(30) },
      { configured: true, state: 'ok' as const, at: null },
      { configured: true, state: 'unknown' as const, at: iso(1) },
      { configured: false, state: 'failed' as const, at: iso(1) },
    ]) {
      assert.deepEqual(buildNotifications({ now: NOW, deploy }), []);
    }
  });

  it('lists only messages still marked new, with the sender', () => {
    const notes = buildNotifications({
      now: NOW,
      messages: [
        { key: 'd1:1', from: 'Sam Rivers', form: 'Contact', receivedAt: iso(3), status: 'new' },
        { key: 'd1:2', from: 'Tom', form: 'Contact', receivedAt: iso(4), status: 'read' },
      ],
    });
    assert.equal(notes.length, 1);
    assert.equal(notes[0].title, 'New message from Sam Rivers');
    assert.equal(notes[0].tool, 'messages');
  });

  it('turns RSVP counts into rows, skipping events with no replies', () => {
    const notes = buildNotifications({
      now: NOW,
      rsvps: [
        { key: 'a', name: 'Spring Brunch', replies: 3 },
        { key: 'b', name: 'VBS', replies: 0 },
      ],
    });
    assert.deepEqual(notes.map((n) => n.title).sort(), ['3 RSVPs for Spring Brunch']);
    assert.equal(
      buildNotifications({ now: NOW, rsvps: [{ key: 'a', name: 'X', replies: 1 }] })[0].title,
      '1 RSVP for X',
    );
  });

  it("lists the site's own sources and opens their tool", () => {
    const notes = buildNotifications({
      now: NOW,
      site: { orders: [{ id: 'a1', title: 'Order 12 is waiting', tool: 'orders', at: iso(1) }] },
    });
    assert.equal(notes.length, 1);
    assert.equal(notes[0].kind, 'site');
    assert.equal(notes[0].title, 'Order 12 is waiting');
    assert.equal(notes[0].tool, 'orders');
  });

  it('sorts newest first and removes duplicate ids', () => {
    const m = { key: 'k', from: 'A', form: 'C', receivedAt: iso(2), status: 'new' };
    const notes = buildNotifications({
      now: NOW,
      messages: [m, m, { ...m, key: 'j', receivedAt: iso(1) }],
    });
    assert.deepEqual(
      notes.map((n) => n.id),
      ['message:j', 'message:k'],
    );
  });

  it('caps each source and the whole list', () => {
    const messages = Array.from({ length: 12 }, (_, i) => ({
      key: `m${i}`,
      from: 'A',
      form: 'C',
      receivedAt: iso(i + 1),
      status: 'new',
    }));
    assert.equal(buildNotifications({ now: NOW, messages }).length, 5);
    assert.ok(MAX_NOTES >= 5);
  });

  it('uses the remembered first-seen time for facts with no time of their own', () => {
    const rsvps = [{ key: 'a', name: 'Brunch', replies: 2 }];
    const first = buildNotifications({ now: NOW, rsvps });
    assert.equal(first[0].inferred, true);
    assert.equal(first[0].at, new Date(NOW).toISOString());
    const stored = newFirstSeen(first, {});
    assert.deepEqual(stored, { 'rsvp:a:2': first[0].at });
    const later = buildNotifications({ now: NOW + 3_600_000, rsvps, firstSeen: stored });
    assert.equal(later[0].at, first[0].at);
    assert.deepEqual(newFirstSeen(later, stored), {});
    assert.deepEqual(pruneFirstSeen({ ...stored, gone: iso(1) }, later), stored);
  });

  it('shortens long names to one line', () => {
    const long = 'A'.repeat(80);
    const [n] = buildNotifications({
      now: NOW,
      messages: [{ key: 'k', from: long, form: 'C', receivedAt: iso(1), status: 'new' }],
    });
    assert.ok(n.title.length < 70);
    assert.ok(n.title.endsWith('...'));
  });
});

describe('read state', () => {
  const notes = buildNotifications({
    now: NOW,
    messages: [
      { key: 'new1', from: 'A', form: 'C', receivedAt: iso(1), status: 'new' },
      { key: 'old1', from: 'B', form: 'C', receivedAt: iso(24 * 6), status: 'new' },
    ],
  });

  it('a fresh browser treats the last three days as read', () => {
    const seen = parseSeen(null, NOW);
    assert.equal(unreadCount(notes, seen), 1);
    assert.equal(isUnread(notes[0], seen), true);
    assert.equal(isUnread(notes[1], seen), false);
  });

  it('reading one row clears just that row', () => {
    const seen = markRead(parseSeen(null, NOW), 'message:new1');
    assert.equal(unreadCount(notes, seen), 0);
    assert.equal(markRead(seen, 'message:new1'), seen);
  });

  it('mark all read clears the list, and a later arrival is unread again', () => {
    const seen = markAllRead(parseSeen(null, NOW), notes, NOW);
    assert.equal(unreadCount(notes, seen), 0);
    const later = buildNotifications({
      now: NOW + 60_000,
      messages: [
        {
          key: 'new2',
          from: 'C',
          form: 'C',
          receivedAt: new Date(NOW + 30_000).toISOString(),
          status: 'new',
        },
      ],
    });
    assert.equal(unreadCount(later, seen), 1);
  });

  it('survives junk in storage', () => {
    for (const raw of ['', 'not json', '{}', '{"before":"nope"}', '[1]', 'null']) {
      assert.equal(parseSeen(raw, NOW).ids.length, 0);
    }
    const kept = parseSeen(JSON.stringify({ before: iso(2), ids: ['a', 5, 'b'] }), NOW);
    assert.deepEqual(kept.ids, ['a', 'b']);
  });

  it('keeps the id list bounded', () => {
    let seen = parseSeen(null, NOW);
    for (let i = 0; i < 300; i++) seen = markRead(seen, `id${i}`);
    assert.equal(seen.ids.length, 200);
    assert.equal(seen.ids.at(-1), 'id299');
  });
});

describe('presentation', () => {
  it('groups into Today and Earlier by calendar day, keeping order', () => {
    const notes = buildNotifications({
      now: NOW,
      messages: [
        { key: 'a', from: 'A', form: 'C', receivedAt: iso(1), status: 'new' },
        { key: 'b', from: 'B', form: 'C', receivedAt: iso(40), status: 'new' },
      ],
    });
    const g = groupByDay(notes, NOW);
    assert.deepEqual(
      g.today.map((n) => n.id),
      ['message:a'],
    );
    assert.deepEqual(
      g.earlier.map((n) => n.id),
      ['message:b'],
    );
  });

  it('writes short relative times', () => {
    assert.equal(shortAgo(iso(0), NOW), 'now');
    assert.equal(shortAgo(new Date(NOW - 5 * 60_000).toISOString(), NOW), '5m');
    assert.equal(shortAgo(iso(3), NOW), '3h');
    assert.equal(shortAgo(iso(30), NOW), 'Yesterday');
    assert.equal(shortAgo(iso(24 * 4), NOW), '4d');
    assert.equal(shortAgo(iso(24 * 21), NOW), '3w');
    assert.equal(shortAgo('nope', NOW), '');
  });

  it('writes the badge and the spoken label', () => {
    assert.equal(badgeText(0), '');
    assert.equal(badgeText(4), '4');
    assert.equal(badgeText(12), '9+');
    assert.equal(bellLabel(0), 'Notifications');
    assert.equal(bellLabel(3), 'Notifications, 3 unread');
  });

  it('uses no em-dashes in any words the Studio shows', () => {
    const notes = buildNotifications({
      now: NOW,
      deploy: { configured: true, state: 'failed', at: iso(1) },
      rsvps: [{ key: 'a', name: 'Brunch', replies: 2 }],
    });
    for (const n of notes) assert.ok(!n.title.includes('—'), n.title);
  });
});
