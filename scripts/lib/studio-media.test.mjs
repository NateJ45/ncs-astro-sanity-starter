// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Tests for scripts/lib/studio-media.mjs (cards 137 and 242): shot config checks and marks.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { marksFor, shotConfigProblems, stepProblems } from './studio-media.mjs';

describe('shot config', () => {
  it('accepts a good one and names what is missing', () => {
    const good = {
      shots: [
        { key: 'home', path: '/' },
        { key: 'notice', path: '/quick-update', steps: [{ do: 'click', target: 'text:Next' }] },
      ],
    };
    assert.deepEqual(shotConfigProblems(good), []);
    assert.equal(stepProblems({ do: 'click' }, 'step 1').length, 1);
    assert.equal(stepProblems({ do: 'fly' }, 'step 1').length, 1);
    assert.equal(shotConfigProblems({ shots: [{ key: 'Bad Key' }] }).length, 2);
  });
  it("checks this site's shot config", () => {
    const f = new URL('../../tools/guide-shots/shots.json', import.meta.url);
    if (!existsSync(f)) return;
    assert.deepEqual(shotConfigProblems(JSON.parse(readFileSync(f, 'utf8'))), []);
  });
});

describe('marks', () => {
  it('turns a box into a ring and a stone in percent of the crop', () => {
    const m = marksFor(
      { x: 110, y: 60, width: 80, height: 30 },
      { x: 10, y: 10, width: 400, height: 200 },
      'Publish',
    );
    assert.deepEqual(m.ring, { kind: 'ring', x: 24.3, y: 23.5, w: 21.5, h: 18 });
    assert.equal(m.stone.label, 'Publish');
  });
});
