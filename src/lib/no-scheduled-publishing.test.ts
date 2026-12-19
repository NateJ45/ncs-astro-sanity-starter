// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// =============================================================================
// Scheduled publishing stays gone (PORTS.md card 247)
// =============================================================================
// The family had its own "Publish automatically at" (card 20): a publishAt field
// and a GitHub job meant to run every half hour. GitHub ran it about every eight
// hours, so the time an editor picked meant little, and nobody used it. It was
// removed from every Studio and guide. This fails if a copied file, a merged branch
// or an old guide brings a piece of it back, or if Sanity's own "Schedule Publish"
// button, which needs a paid plan, is switched on.
//
// "Show from" and "Hide after" on a notice are another thing and stay: the website
// build reads those dates, nothing publishes.
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** The field, its helper and its group, the guide that taught it, and its label. */
const GONE =
  /\bpublishAt\b|\bpublishAtField\b|\bPUBLISH_AT_GROUP\b|\bpublish-due\b|\(guide:publish-later|guide: 'publish-later'|Publish automatically at/;

/** Every file an editor's screens come from: the schema, the guides, the site's own config. */
const LOOK_IN = ['src/sanity', 'sanity.config.ts'];

function filesIn(path: string): string[] {
  const full = join(ROOT, path);
  if (!existsSync(full)) return [];
  if (/\.(ts|tsx)$/.test(path)) return [path];
  return readdirSync(full, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() || /\.(ts|tsx)$/.test(e.name) ? filesIn(`${path}/${e.name}`) : [],
  );
}

test('no schema, guide or Studio screen brings "Publish automatically at" back', () => {
  const files = LOOK_IN.flatMap(filesIn);
  assert.ok(files.length > 20, 'found no Studio files to look at');
  const found = files.flatMap((f) =>
    readFileSync(join(ROOT, f), 'utf8')
      .split('\n')
      .flatMap((line, i) => (GONE.test(line) ? [`${f}:${i + 1}: ${line.trim()}`] : [])),
  );
  assert.deepEqual(found, []);
});

test('the job that published drafts is gone', () => {
  for (const f of ['scripts/publish-due.mjs', '.github/workflows/publish-due.yml'])
    assert.equal(existsSync(join(ROOT, f)), false, f);
});

test("Sanity's own Schedule Publish stays off", () => {
  const config = readFileSync(join(ROOT, 'sanity.config.ts'), 'utf8');
  assert.match(config, /scheduledDrafts: \{ enabled: false \}/);
});
