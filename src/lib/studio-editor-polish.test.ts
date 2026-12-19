// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  GIVE_UP_MS,
  applyPoll,
  editedLine,
  firstName,
  isNewerBuild,
  publishHint,
  publishMoment,
  BUILD_STAMP_GAP_MS,
  planUndoTrash,
  planUndoUnpublish,
  relativeTime,
  shouldPoll,
  showsOnSite,
  startWatch,
  watchCopy,
  type WatchState,
} from './studio-editor-polish.ts';

const NOW = Date.parse('2026-12-12T18:00:00Z');
const ago = (ms: number) => new Date(NOW - ms).toISOString();
const MIN = 60_000;

test('relative time reads naturally at each size', () => {
  assert.equal(relativeTime(ago(10_000), NOW), 'just now');
  assert.equal(relativeTime(ago(MIN), NOW), '1 minute ago');
  assert.equal(relativeTime(ago(8 * MIN), NOW), '8 minutes ago');
  assert.equal(relativeTime(ago(60 * MIN), NOW), '1 hour ago');
  assert.equal(relativeTime(ago(5 * 60 * MIN), NOW), '5 hours ago');
  assert.equal(relativeTime(ago(30 * 60 * MIN), NOW), 'yesterday');
  assert.equal(relativeTime(ago(4 * 24 * 60 * MIN), NOW), '4 days ago');
  assert.match(relativeTime(ago(40 * 24 * 60 * MIN), NOW) ?? '', /^on \w{3} \d+, \d{4}$/);
});

test('relative time copes with a missing, bad or future time', () => {
  assert.equal(relativeTime(undefined, NOW), null);
  assert.equal(relativeTime('not a date', NOW), null);
  assert.equal(relativeTime(new Date(NOW + 5 * MIN).toISOString(), NOW), 'just now');
});

test('the header line names the editor only when known', () => {
  assert.equal(editedLine(ago(8 * MIN), NOW, 'Sam'), 'Edited 8 minutes ago by Sam');
  assert.equal(editedLine(ago(8 * MIN), NOW, 'you'), 'Edited 8 minutes ago by you');
  assert.equal(editedLine(ago(8 * MIN), NOW, null), 'Edited 8 minutes ago');
  assert.equal(editedLine(undefined, NOW, 'Sam'), null);
});

test('first name takes the first word', () => {
  assert.equal(firstName('Sam Smith'), 'Sam');
  assert.equal(firstName('  Sam '), 'Sam');
  assert.equal(firstName(''), null);
  assert.equal(firstName(undefined), null);
});

test('a build counts as newer only when it is after the publish and the old build', () => {
  const since = NOW;
  assert.equal(isNewerBuild(ago(-3 * MIN), since), true);
  assert.equal(isNewerBuild(ago(3 * MIN), since), false);
  assert.equal(isNewerBuild(null, since), false);
  assert.equal(isNewerBuild('nonsense', since), false);
  // A slow Studio clock: the publish is stamped before the old build, so the
  // time check alone would pass. The baseline check catches it.
  const oldBuild = new Date(NOW + MIN).toISOString();
  assert.equal(isNewerBuild(oldBuild, since), true);
  assert.equal(isNewerBuild(oldBuild, since, oldBuild), false);
  assert.equal(isNewerBuild(new Date(NOW + 3 * MIN).toISOString(), since, oldBuild), true);
});

test('a publish starts an updating status; the next newer build makes it live', () => {
  let s: WatchState = startWatch({ phase: 'idle' }, NOW, ago(30 * MIN));
  assert.equal(s.phase, 'updating');
  s = applyPoll(s, ago(30 * MIN), NOW + 20_000);
  assert.equal(s.phase, 'updating');
  s = applyPoll(s, new Date(NOW + 2 * MIN).toISOString(), NOW + 2 * MIN + 5_000);
  assert.equal(s.phase, 'live');
});

test('publishes in a row share one status and keep the first baseline', () => {
  const first = startWatch({ phase: 'idle' }, NOW, ago(30 * MIN));
  const second = startWatch(first, NOW + MIN, null);
  assert.equal(second.phase, 'updating');
  if (second.phase !== 'updating') return;
  assert.equal(second.since, NOW + MIN);
  assert.equal(second.baseline, ago(30 * MIN));
});

test('it stops waiting after twelve minutes', () => {
  let s: WatchState = startWatch({ phase: 'idle' }, NOW, ago(30 * MIN));
  s = applyPoll(s, ago(30 * MIN), NOW + GIVE_UP_MS - 1);
  assert.equal(s.phase, 'updating');
  s = applyPoll(s, ago(30 * MIN), NOW + GIVE_UP_MS);
  assert.equal(s.phase, 'unsure');
});

test('two failed checks in a row fall back; one success in between resets the count', () => {
  let s: WatchState = startWatch({ phase: 'idle' }, NOW, null);
  s = applyPoll(s, null, NOW + 20_000);
  assert.equal(s.phase, 'updating');
  s = applyPoll(s, ago(30 * MIN), NOW + 40_000);
  s = applyPoll(s, null, NOW + 60_000);
  assert.equal(s.phase, 'updating');
  s = applyPoll(s, null, NOW + 80_000);
  assert.equal(s.phase, 'unsure');
});

test('polling ignores finished states and a hidden tab', () => {
  const live: WatchState = { phase: 'live', since: NOW };
  assert.equal(applyPoll(live, null, NOW), live);
  const updating = startWatch({ phase: 'idle' }, NOW, null);
  assert.equal(shouldPoll(updating, true), true);
  assert.equal(shouldPoll(updating, false), false);
  assert.equal(shouldPoll(live, true), false);
});

test('the words: updating, live and the fallback', () => {
  const updating = watchCopy(startWatch({ phase: 'idle' }, NOW, null));
  assert.equal(updating?.title, 'Published. Updating the website...');
  assert.match(updating?.body ?? '', /about 2 minutes/);
  assert.equal(updating?.link, false);
  const live = watchCopy({ phase: 'live', since: NOW });
  assert.equal(live?.title, 'Live on the website');
  assert.equal(live?.link, true);
  assert.equal(
    watchCopy({ phase: 'unsure', since: NOW })?.body,
    'Usually live within a few minutes.',
  );
  assert.equal(watchCopy({ phase: 'idle' }), null);
  for (const c of [updating, live]) assert.ok(!/—/.test(`${c?.title}${c?.body}`));
});

test('only types that reach the website get a status', () => {
  assert.equal(showsOnSite('post'), true);
  assert.equal(showsOnSite('siteSettings'), true);
  assert.equal(showsOnSite('trashedItem'), false);
  assert.equal(showsOnSite('studioWeek'), false);
  assert.equal(showsOnSite('studioStaff'), false);
});

test('undo of a trash puts the published copy and the draft back under their own ids', () => {
  const plan = planUndoTrash(
    'drafts.abc',
    { _id: 'abc', _type: 'post', _rev: 'r1', _updatedAt: 'x', title: 'Old' },
    { _id: 'drafts.abc', _type: 'post', _rev: 'r2', title: 'New' },
  );
  assert.deepEqual(
    plan.create.map((d) => d._id),
    ['abc', 'drafts.abc'],
  );
  assert.ok(plan.create.every((d) => !('_rev' in d) && !('_updatedAt' in d)));
  assert.equal(plan.create[1].title, 'New');
});

test('undo of a trash works with only a draft, and refuses an empty one', () => {
  const plan = planUndoTrash('abc', null, { _id: 'drafts.abc', _type: 'post', title: 'x' });
  assert.deepEqual(
    plan.create.map((d) => d._id),
    ['drafts.abc'],
  );
  assert.throws(() => planUndoTrash('abc', null, null));
});

test('undo of an unpublish writes the published copy back and drops a draft it only made', () => {
  const pub = { _id: 'abc', _type: 'page', _rev: 'r', title: 'Hi' };
  const fresh = planUndoUnpublish('abc', pub, false);
  assert.deepEqual(fresh.create, [{ _id: 'abc', _type: 'page', title: 'Hi' }]);
  assert.deepEqual(fresh.remove, ['drafts.abc']);
  const kept = planUndoUnpublish('abc', pub, true);
  assert.deepEqual(kept.remove, []);
  assert.throws(() => planUndoUnpublish('abc', null, true));
});

test('a build already running when the publish happened does not count (E12)', () => {
  // The first publish's build is stamped late, a little after the second publish a minute later.
  const second = NOW;
  const firstBuildStamp = new Date(NOW + 4_000).toISOString();
  assert.equal(isNewerBuild(firstBuildStamp, second), false);
  assert.equal(isNewerBuild(new Date(NOW + BUILD_STAMP_GAP_MS - 1).toISOString(), second), false);
  assert.equal(isNewerBuild(new Date(NOW + BUILD_STAMP_GAP_MS).toISOString(), second), true);
  let s: WatchState = startWatch({ phase: 'idle' }, second, ago(30 * MIN));
  s = applyPoll(s, firstBuildStamp, NOW + 4_000);
  assert.equal(s.phase, 'updating');
  s = applyPoll(s, new Date(NOW + 100_000).toISOString(), NOW + 105_000);
  assert.equal(s.phase, 'live');
});

test('the publish moment is the server time when readable', () => {
  assert.equal(publishMoment('2026-12-12T10:00:00Z', 5), Date.parse('2026-12-12T10:00:00Z'));
  assert.equal(publishMoment('nonsense', 5), 5);
  assert.equal(publishMoment(undefined, 5), 5);
});

test('the disabled Publish button says why', () => {
  assert.equal(publishHint('Published', true), 'Nothing new to publish');
  assert.equal(publishHint('Publish', true), 'Not ready to publish yet');
  assert.equal(publishHint('Publishing...', true), null);
  assert.equal(publishHint('Publish', false), null);
});

// Taking a document off the website
import { canTakeOff, takeOffRequest } from './studio-editor-polish.ts';

test('R2: nothing new reads calmly; only a real error says not ready', () => {
  const idle = { hasDraft: false, published: true, hasErrors: false };
  assert.equal(publishHint('Publish', true, idle), 'Up to date on the website');
  assert.equal(
    publishHint('Publish', true, { ...idle, published: false }),
    'Nothing new to publish',
  );
  assert.equal(publishHint('Published', true, idle), 'Up to date on the website');
  assert.equal(publishHint('Publish', true, { ...idle, hasDraft: true }), 'Checking your changes');
  assert.equal(
    publishHint('Publish', true, { hasDraft: true, published: true, hasErrors: true }),
    'Not ready to publish yet',
  );
  assert.equal(publishHint('Publishing...', true, idle), null);
  assert.equal(publishHint('Publish', false, idle), null);
});

test('R1: Take off the website is offered only where it belongs', () => {
  const opts = { singletons: new Set(['homePage']), pageTypes: new Set(['page']) };
  assert.equal(canTakeOff('post', true, opts), true);
  assert.equal(canTakeOff('post', false, opts), false); // no published copy to take off
  assert.equal(canTakeOff('page', true, opts), false); // pages use Archive
  assert.equal(canTakeOff('homePage', true, opts), false);
  assert.equal(canTakeOff('post', true, { ...opts, liveEdit: true }), false);
  assert.equal(canTakeOff('trashedItem', true, opts), false);
});

test('R1: the request is the Actions API unpublish, and Undo puts it back', () => {
  assert.deepEqual(takeOffRequest('drafts.abc'), {
    actionType: 'sanity.action.document.unpublish',
    draftId: 'drafts.abc',
    publishedId: 'abc',
  });
  // The toast's Undo is the existing plan: write the published copy back, drop a draft that
  // was only a copy.
  const pub = { _id: 'abc', _type: 'post', title: 'Spring' };
  const plan = planUndoUnpublish('abc', pub, false);
  assert.equal(plan.create[0]._id, 'abc');
  assert.deepEqual(plan.remove, ['drafts.abc']);
  assert.deepEqual(planUndoUnpublish('abc', pub, true).remove, []);
});

test('publishHint: nothing waiting beats an old error on the live copy', () => {
  assert.equal(
    publishHint('Publish', true, { hasDraft: false, published: true, hasErrors: true }),
    'Up to date on the website',
  );
  assert.equal(
    publishHint('Publish', true, { hasDraft: false, published: false, hasErrors: true }),
    'Nothing new to publish',
  );
});
