// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { rememberPlace, resumePath, studioPathOf, toolOfPath } from './studio-motion.ts';

const HASH = 'https://x.org/studio/#/studio/home';
const PATH = 'https://x.org/bench/studio/home';

describe('studioPathOf', () => {
  it('reads the part after # in a hash-routed Studio', () => {
    assert.equal(studioPathOf('/studio/#/studio/rota', HASH), '/studio/rota');
  });
  it('says no to a page outside a hash-routed Studio', () => {
    assert.equal(studioPathOf('/about/', HASH), null);
    assert.equal(studioPathOf('https://other.org/studio/#/studio/rota', HASH), null);
  });
  it('reads path and query otherwise', () => {
    assert.equal(studioPathOf('/bench/studio/a?b=1', PATH), '/bench/studio/a?b=1');
  });
});

describe('toolOfPath', () => {
  it('finds the tool after the base path', () => {
    assert.equal(toolOfPath('/studio/structure/pages;page', '/studio'), 'structure');
    assert.equal(toolOfPath('/studio/presentation?preview=/', '/studio'), 'presentation');
    assert.equal(toolOfPath('/home', '/'), 'home');
  });
  it('is null outside the workspace or at its root', () => {
    assert.equal(toolOfPath('/studios/home', '/studio'), null);
    assert.equal(toolOfPath('/studio', '/studio'), null);
  });
});

describe('resume', () => {
  const a = rememberPlace({}, '/studio/structure/pages;page;abc', '/studio');
  it('goes back to the remembered place from another tool', () => {
    assert.equal(resumePath(a, 'structure', 'home'), '/studio/structure/pages;page;abc');
  });
  it('starts over when already there, or when never visited', () => {
    assert.equal(resumePath(a, 'structure', 'structure'), null);
    assert.equal(resumePath(a, 'rota', 'home'), null);
  });
  it('keeps the same object when nothing changed, and skips intent doorways', () => {
    assert.equal(rememberPlace(a, '/studio/structure/pages;page;abc', '/studio'), a);
    assert.equal(rememberPlace(a, '/studio/intent/edit/id=x', '/studio'), a);
    assert.equal(rememberPlace(a, '/studio/structure/intent/edit/id=x/', '/studio'), a);
    assert.equal(rememberPlace(a, '/studio/structure/__resolve__x%2Ctype%3Dpage', '/studio'), a);
  });
});
