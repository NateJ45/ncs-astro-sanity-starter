// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Home's setup checklist (src/lib/studio-launch.ts).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  launchItems,
  launchProgress,
  launchQuery,
  parseTicked,
  type LaunchStep,
} from './studio-launch.ts';

const STEPS: LaunchStep[] = [
  {
    id: 'posts',
    title: 'Write three posts',
    why: 'w',
    check: 'count(*[_type == "post"])',
    need: 3,
  },
  {
    id: 'phone',
    title: 'Add the phone number',
    why: 'w',
    check: 'defined(*[_id == "s"][0].phone)',
  },
  { id: 'inbox', title: 'Pick an inbox', why: 'w', tick: true, ask: 'Our inbox' },
  { id: 'photos', title: 'Photos', why: 'w', check: 'count(*[_type == "p"])', tick: true },
];

describe('launchQuery', () => {
  it('asks once for every step with a check', () => {
    assert.equal(
      launchQuery(STEPS.slice(0, 3)),
      '{"posts": count(*[_type == "post"]), "phone": defined(*[_id == "s"][0].phone)}',
    );
    assert.equal(launchQuery([STEPS[2]]), null);
    assert.equal(launchQuery([]), null);
  });
});

describe('launchItems', () => {
  it('counts towards a number and reads a yes or no', () => {
    const items = launchItems(STEPS, { posts: 2, phone: true });
    assert.equal(items[0].done, false);
    assert.equal(items[0].detail, '2 of 3 so far.');
    assert.equal(items[1].done, true);
    assert.equal(launchItems(STEPS, { posts: 3 })[0].done, true);
  });
  it('a tick step waits for its owner', () => {
    assert.equal(launchItems(STEPS, {})[2].done, false);
    assert.equal(launchItems(STEPS, {})[2].tickId, 'inbox');
    assert.equal(launchItems(STEPS, {}, ['inbox'])[2].done, true);
  });
  it('a step with both cannot be ticked before its check passes', () => {
    assert.equal(launchItems(STEPS, { photos: 0 }, ['photos'])[3].done, false);
    assert.equal(launchItems(STEPS, { photos: 0 })[3].tickId, undefined);
    assert.equal(launchItems(STEPS, { photos: 1 }, ['photos'])[3].done, true);
  });
});

describe('progress and storage', () => {
  it('rounds the percent, and an empty list is not complete', () => {
    const p = launchProgress(launchItems(STEPS, { phone: true }));
    assert.deepEqual(p, { done: 1, total: 4, percent: 25, complete: false });
    assert.equal(launchProgress([]).complete, false);
  });
  it('keeps only ids that can be ticked and survives junk', () => {
    assert.deepEqual(parseTicked('["inbox","posts","gone",4]', STEPS), ['inbox']);
    assert.deepEqual(parseTicked('nope', STEPS), []);
    assert.deepEqual(parseTicked(null, STEPS), []);
  });
});
