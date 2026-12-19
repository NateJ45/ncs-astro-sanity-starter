// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { docStatus } from './studio-status.ts';

const now = Date.parse('2026-12-12T12:00:00Z');

test('published with nothing waiting is live', () => {
  assert.equal(docStatus({ published: true, draft: false, now }), 'live');
});
test('published with a draft is changes', () => {
  assert.equal(docStatus({ published: true, draft: true, now }), 'changes');
});
test('never published is draft', () => {
  assert.equal(docStatus({ published: false, draft: true, now }), 'draft');
});
test('published past its end date is ended', () => {
  assert.equal(
    docStatus({ published: true, draft: false, endsAt: '2026-12-01T00:00:00Z', now }),
    'ended',
  );
});

// Decide archiving from the published copy.
import { STATE_HINTS } from './studio-status.ts';

const NOW = Date.parse('2026-12-12T18:00:00Z');

test('a published copy that is archived is off the website, with or without a draft', () => {
  const base = { published: true, archivedPublished: true, now: NOW };
  assert.equal(docStatus({ ...base, draft: false }), 'archived');
  assert.equal(docStatus({ ...base, draft: true, archivedDraft: true }), 'archivedEdits');
  assert.equal(docStatus({ ...base, draft: true, archivedDraft: false }), 'restorePending');
  assert.ok(!/still on the website/i.test(STATE_HINTS.archivedEdits));
  assert.ok(!/still on the website/i.test(STATE_HINTS.archived));
});

test('only an archived draft over a live published copy says it is still on the website', () => {
  const s = docStatus({ published: true, draft: true, archivedDraft: true, now: NOW });
  assert.equal(s, 'archivedPending');
  assert.match(STATE_HINTS.archivedPending, /still on the website/);
  // Never published: nothing is on the website to wait on.
  assert.equal(
    docStatus({ published: false, draft: true, archivedDraft: true, now: NOW }),
    'archived',
  );
});
