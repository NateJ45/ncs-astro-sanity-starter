// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// A guide may only name buttons, menus and screens this Studio has (card 242)
// =============================================================================
// Guides rot in silence: a label changes, and the guide goes on naming the old one. So every
// `name in backticks` and every stop of a "Where to go" path is looked up in the words this
// Studio really draws, which studio-words.ts reads from the code and config behind
// sanity.config.ts (and from Sanity's own English). Nothing is typed out twice: change a
// label and this test names each guide to fix.
//
// A name that belongs to a phone, a browser or another website goes in
// src/sanity/guides/outside.ts (the site's own file; leaving it out allows none). A site whose own
// screens lack a name the shared ones draw lists it there too, in NOT_IN_THIS_STUDIO (card 248).
// =============================================================================

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { guides } from '../sanity/guides/content.ts';
import { blocksOf, blockTexts, guideTexts, type KitGuideBlock } from './guide-wiki.ts';
import { inlineParts } from './studio-look.ts';
import { plainName, studioHas } from './studio-words.ts';

// Both files are optional: a site may have no outside names, or write its own phone guides.
async function loadOwn(name: string): Promise<Record<string, unknown>> {
  const file = new URL(`../sanity/guides/${name}`, import.meta.url);
  return existsSync(file) ? ((await import(file.href)) as Record<string, unknown>) : {};
}

async function outsideNames(): Promise<Set<string>> {
  const own = ((await loadOwn('outside.ts')).OUTSIDE_NAMES ?? {}) as Record<string, string[]>;
  const phone = ((await loadOwn('phoneGuides.ts')).PHONE_OUTSIDE_NAMES ?? []) as string[];
  return new Set([...phone, ...Object.values(own).flat()].map(plainName));
}

/** Every name a block puts in backticks, and every stop of its path. Looks inside fold-outs. */
function namesIn(block: KitGuideBlock): string[] {
  if (block.kind === 'fold') {
    return [...buttons(block.title), ...block.body.flatMap(namesIn)];
  }
  // A path to an outside website names that website's own places.
  if (block.kind === 'path') return block.link && 'url' in block.link ? [] : block.items;
  return blockTexts(block).flatMap(buttons);
}
const buttons = (text: string): string[] =>
  inlineParts(text).flatMap((p) => (p.kind === 'button' ? [p.text] : []));

describe('what the guides call things', () => {
  it('names only buttons, menus and screens this Studio has', async () => {
    const outside = await outsideNames();
    const wrong: string[] = [];
    for (const g of guides) {
      const names = new Set([
        ...guideTexts({ ...g, body: [] }).flatMap(buttons), // the line under the title, and the facts
        ...blocksOf(g).flatMap(namesIn),
      ]);
      for (const n of names) {
        if (!studioHas(n) && !outside.has(plainName(n))) wrong.push(`${g.slug}: "${n}"`);
      }
    }
    assert.deepEqual(
      wrong,
      [],
      'These names are not in the Studio. Fix the guide to say what the Studio says; a name from a phone or another website goes in src/sanity/guides/outside.ts.',
    );
  });

  // Sanity draws a document's actions in the menu at the bottom right, never in the row of icons at
  // the top. "Share a preview" was once said to be the first icon there (card 246).
  it('looks for nothing in the row of icons that is in the menu at the bottom right', () => {
    const folder = new URL('../sanity/', import.meta.url);
    const actions = new Set<string>();
    for (const name of readdirSync(folder, { recursive: true, encoding: 'utf8' })) {
      if (!/\.tsx?$/.test(name)) continue;
      const code = readFileSync(new URL(name.replace(/\\/g, '/'), folder), 'utf8');
      if (!code.includes('DocumentActionComponent')) continue;
      for (const m of code.matchAll(/\blabel: '([^']+)'/g)) actions.add(plainName(m[1]));
    }
    assert.ok(actions.size > 0, 'found no document actions to check against');
    const wrong = guides.flatMap((g) =>
      blocksOf(g)
        .flatMap(blockTexts)
        .filter((text) => /\bicons\b/.test(text))
        .flatMap((text) => buttons(text).filter((n) => actions.has(plainName(n))))
        .map((n) => `${g.slug}: "${n}"`),
    );
    assert.deepEqual(
      wrong,
      [],
      'These are behind the three dots at the bottom right, not in the icons.',
    );
  });

  // On a wide screen Publish is in the top bar and the three dots stay at the bottom right; on a
  // phone both are at the bottom. Only "the three dots at the bottom right" is right on both.
  it('never says the three dots are beside Publish', () => {
    const old = /\b(dots|menu|lower)\b[^.]{0,20}\b(beside|next to|by)\b[^.]{0,20}\bPublish\b/i;
    assert.match('Click the three dots beside the `Publish` button.', old);
    assert.match('Use Discard changes in the menu next to Publish.', old);
    const wrong = guides.flatMap((g) =>
      blocksOf(g)
        .flatMap(blockTexts)
        .filter((text) => old.test(text))
        .map((text) => `${g.slug}: ${text}`),
    );
    const folder = new URL('../sanity/', import.meta.url);
    for (const name of readdirSync(folder, { recursive: true, encoding: 'utf8' })) {
      if (!/\.tsx$/.test(name)) continue;
      const lines = readFileSync(new URL(name.replace(/\\/g, '/'), folder), 'utf8').split('\n');
      lines.forEach((line, i) => {
        if (old.test(line) && !/^\s*(\/\/|\*|\/\*)/.test(line)) wrong.push(`${name}:${i + 1}`);
      });
    }
    assert.deepEqual(wrong, [], 'Say "the three dots at the bottom right".');
  });

  it('points at no video clip', () => {
    for (const g of guides) {
      const text = [g.title, ...guideTexts(g)].join(' ');
      assert.doesNotMatch(
        text,
        /\b(watch (how|the|this|it)|the (video|clip|film) (shows|above|below)|short (video|clip))\b/i,
        `${g.slug} points at a clip; guides have none`,
      );
      assert.ok(
        !blocksOf(g).some((b) => b.kind === 'video'),
        `${g.slug} has a video block; take it out`,
      );
    }
  });

  it('the checker knows the new names from the old ones', async () => {
    const absent = ((await loadOwn('outside.ts')).NOT_IN_THIS_STUDIO ?? []) as string[];
    for (const name of [
      'Publish',
      'Live preview',
      'Add a section',
      'Site Guide',
      'Discard changes',
      'Your pages', // drawn by a part of the old Home that the new one still uses
    ])
      if (absent.includes(name))
        assert.ok(
          !studioHas(name),
          `"${name}" is in the Studio: take it out of NOT_IN_THIS_STUDIO`,
        );
      else assert.ok(studioHas(name), `"${name}" is in the Studio`);
    for (const name of ['Presentation', '+ Add item', 'Watch how it is done', 'A made-up button'])
      assert.ok(!studioHas(name), `"${name}" is not in the Studio`);
  });
});
