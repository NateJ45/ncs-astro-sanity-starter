// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// Every Studio tour step points at something that is still drawn
// =============================================================================
// When a Studio's screens change, its tours can keep pointing at the
// old ones, so a person presses "Show me" and the spotlight lands on nothing.
// This test reads src/sanity/studio-tours.ts and, for every step, looks in the
// component source for the anchor it names. It is a grep, not a browser: it
// cannot say the thing is on screen, only that SOME component still draws an
// element with that name. A tour step that fails here names a screen that moved.
//
// What counts as drawn:
//   - a plain anchor ('table-tabs'): `data-tour="table-tabs"` (or `tour="..."`,
//     the Home card prop) somewhere under src/sanity;
//   - 'tool-<name>': the rail sets data-tour={`tool-${tool.name}`} and <name> is a
//     tool in kit.config.ts `toolOrder`;
//   - 'field:<path>': a schema field with that name;
//   - 'quick:<id>': a Quick update form with that id in kit.config.ts;
//   - a Sanity name ('publish', 'document-menu'): the list in studio-tour.ts;
//   - NOT allowed: 'tool:<name>' (it looks for Sanity's top-bar tab, which this
//     Studio's sidebar does not draw) and 'css:<selector>' (fragile; add a
//     data-tour hook to an interface component instead).
// It also holds each tour to 8 steps at most, one popover per idea.
// =============================================================================

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { SANITY_ANCHORS } from './studio-tour.ts';
import type { StudioTarget } from './studio-kit.ts';

const ROOT = resolve(import.meta.dirname, '..', '..');

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx|ts)$/.test(name) && !/\.test\./.test(name)) out.push(p);
  }
  return out;
}

// The kit's own Home (HomeTool, HomeCards, HomeBanner) is swapped out for the interface's
// (src/sanity/interface/home/Home.tsx), so the hooks only they draw (home-pages,
// home-videos) are not on screen and must not count as drawn.
const REPLACED = /[\\/]kit[\\/](HomeTool|HomeCards|HomeBanner)\.tsx$/;
const sources = walk(join(ROOT, 'src', 'sanity'))
  .filter((p) => !REPLACED.test(p))
  .map((p) => readFileSync(p, 'utf8'));
const all = sources.join('\n');
const schemaText = walk(join(ROOT, 'src', 'sanity', 'schemaTypes'))
  .map((p) => readFileSync(p, 'utf8'))
  .join('\n');
const shell = readFileSync(join(ROOT, 'src', 'sanity', 'interface', 'shell', 'Shell.tsx'), 'utf8');
const kitConfig = readFileSync(join(ROOT, 'src', 'sanity', 'kit.config.ts'), 'utf8');

/** The names the components draw as data-tour (or the Home card's `tour` prop). */
const drawn = new Set<string>();
for (const m of all.matchAll(/(?:data-tour|\btour)=\{?["']([a-z][a-z0-9-]*)["']\}?/g)) {
  drawn.add(m[1]);
}

/** Why an anchor is not drawn, or null when it is. */
export function anchorProblem(anchor: string): string | null {
  if (anchor.startsWith('css:')) return 'css: anchors are fragile; add a data-tour hook instead';
  if (anchor.startsWith('tool:')) {
    return "tool: looks for Sanity's top-bar tab, which the sidebar does not draw; use tool-<name>";
  }
  if (anchor.startsWith('field:')) {
    const first = anchor.slice(6).split('.')[0];
    return schemaText.includes(`name: '${first}'`) ? null : `no schema field named "${first}"`;
  }
  if (anchor.startsWith('quick:')) {
    const id = anchor.slice(6);
    return kitConfig.includes(`id: '${id}'`) || all.includes(`dataQuick="${id}"`)
      ? null
      : `no Quick update form with id "${id}"`;
  }
  if (SANITY_ANCHORS[anchor]) return null;
  if (anchor.startsWith('tool-')) {
    const name = anchor.slice(5);
    return shell.includes('`tool-${tool.name}`') && kitConfig.includes(`'${name}'`)
      ? null
      : `the rail has no tool "${name}"`;
  }
  return drawn.has(anchor) ? null : `no component draws data-tour="${anchor}"`;
}

function targetProblem(t: StudioTarget): string | null {
  if ('create' in t) {
    return schemaText.includes(`name: '${t.create}'`) ? null : `no document type "${t.create}"`;
  }
  if ('doc' in t) {
    const type = t.type ?? t.doc;
    return schemaText.includes(`name: '${type}'`) ? null : `no document type "${type}"`;
  }
  return null;
}

// The interface can be off, or this site may draw its own screens: then there is nothing to hold.
const OFF = /enabled: false/.test(
  readFileSync(join(ROOT, 'src', 'sanity', 'studioInterface.config.ts'), 'utf8'),
);

describe("this site's tour anchors", { skip: OFF }, () => {
  it('every step names something a component still draws', async () => {
    const site = await import('../sanity/studio-tours.ts');
    const problems: string[] = [];
    for (const tour of site.TOURS) {
      for (const [i, step] of tour.steps.entries()) {
        const where = `${tour.id} step ${i + 1} ("${step.title}")`;
        if (step.anchor) {
          const why = anchorProblem(step.anchor);
          if (why) problems.push(`${where}: anchor "${step.anchor}": ${why}`);
        }
        if (step.goTo) {
          const why = targetProblem(step.goTo);
          if (why) problems.push(`${where}: goTo: ${why}`);
        }
      }
    }
    assert.deepEqual(problems, []);
  });

  it('keeps each tour short (8 steps at most) with an anchor on most steps', async () => {
    const site = await import('../sanity/studio-tours.ts');
    for (const tour of site.TOURS) {
      assert.ok(
        tour.steps.length >= 1 && tour.steps.length <= 8,
        `${tour.id} has ${tour.steps.length} steps`,
      );
      const anchored = tour.steps.filter((s) => s.anchor).length;
      assert.ok(anchored >= tour.steps.length - 1, `${tour.id}: too many steps with no anchor`);
    }
  });

  it('the checker itself catches a missing anchor', () => {
    assert.ok(anchorProblem('home-pages'), 'the removed Pages tile must not pass');
    assert.ok(anchorProblem('tool:structure'));
    assert.ok(anchorProblem('css:.rail'));
    assert.ok(anchorProblem('tool-nope'));
    assert.equal(anchorProblem('table-tabs'), null);
    assert.equal(anchorProblem('tool-structure'), null);
    assert.equal(anchorProblem('home-fix-it'), null);
    assert.equal(anchorProblem('publish'), null);
    assert.equal(anchorProblem('field:title'), null);
  });
});
