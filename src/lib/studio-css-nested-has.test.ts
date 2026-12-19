// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// Guard: no Studio style rule nests one :has() inside another
// =============================================================================
// CSS does not allow :has() inside :has(). A browser drops the WHOLE rule when it
// meets one, with no error anywhere, so the fix it carried never applies. That
// shipped once: the section editor's menu rule read `body:has(${DIALOG}) ...`
// where DIALOG already held a :has(), and the photo menus stayed hidden under the
// editor. This test reads every Studio style file as text and fails on either
// shape: a literal nested :has(), or a constant that holds :has() used inside one.
// =============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..', 'sanity');

/** Every file under src/sanity that carries CSS in template strings. */
function styleFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...styleFiles(full));
    else if (/\.css\.ts$/.test(name)) out.push(full);
  }
  return out;
}

/** True when the text right after a ":has(" opener reaches another ":has(" before it closes. */
function nestedHas(text: string): number[] {
  const hits: number[] = [];
  let from = 0;
  for (;;) {
    const at = text.indexOf(':has(', from);
    if (at === -1) break;
    let depth = 1;
    let i = at + 5;
    while (i < text.length && depth > 0) {
      if (text.startsWith(':has(', i)) {
        hits.push(at);
        break;
      }
      if (text[i] === '(') depth += 1;
      else if (text[i] === ')') depth -= 1;
      i += 1;
    }
    from = at + 5;
  }
  return hits;
}

const lineOf = (text: string, index: number) => text.slice(0, index).split('\n').length;

test('there are Studio style files to check', () => {
  assert.ok(styleFiles(ROOT).length >= 4);
});

test('no Studio style rule nests :has() inside :has()', () => {
  const problems: string[] = [];
  for (const file of styleFiles(ROOT)) {
    const text = readFileSync(file, 'utf8');
    // Constants whose value already holds a :has().
    const holders = [
      ...text.matchAll(
        /const\s+([A-Z][A-Z0-9_]*)\s*=\s*(['"`])((?:(?!\2).)*:has\((?:(?!\2).)*)\2/gs,
      ),
    ].map((m) => m[1]);
    // Put each such constant's marker in place of its use, so the scan below sees it.
    let flat = text;
    for (const name of holders) flat = flat.replaceAll('${' + name + '}', ':has(x)');
    for (const at of nestedHas(flat)) {
      problems.push(`${file.replace(ROOT, 'src/sanity')}:${lineOf(flat, at)}`);
    }
  }
  assert.deepEqual(
    problems,
    [],
    `nested :has() (the browser drops these rules):\n${problems.join('\n')}`,
  );
});

test('the scan catches both shapes', () => {
  assert.equal(nestedHas('a:has(b:has(c)){}').length, 1);
  assert.equal(nestedHas('a:has(b) c:has(d){}').length, 0);
  assert.equal(nestedHas('a:has(> [x="y"]) b{}').length, 0);
});
