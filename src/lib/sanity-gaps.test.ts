// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { withoutGaps } from './sanity-gaps.ts';

describe('withoutGaps', () => {
  it('takes a deleted document out of a list, however deep', () => {
    assert.deepEqual(withoutGaps({ a: [{ posts: [null, { title: 'x', photo: null }] }, null] }), {
      a: [{ posts: [{ title: 'x', photo: null }] }],
    });
  });

  it('leaves everything else alone', () => {
    for (const v of [null, 0, '', false, 'x', { a: null }, [0, false, '']]) {
      assert.deepEqual(withoutGaps(v), v);
    }
  });
});
