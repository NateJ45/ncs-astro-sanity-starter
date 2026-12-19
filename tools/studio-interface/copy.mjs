#!/usr/bin/env node
// Foundation, edit with care
// =============================================================================
// Copy the Studio interface (PORTS.md card 241) from this starter into a site
// =============================================================================
//   node tools/studio-interface/copy.mjs ../../clients/some-site            # only says what it would do
//   node tools/studio-interface/copy.mjs ../../clients/some-site --apply    # copies
//
// Run it from a starter checkout that is on the latest main. It copies the PORTABLE files byte for
// byte and then reads every import in them: a file the site lacks is listed, with "copy it too"
// when the starter's copy is PORTABLE and "the site writes its own" when it is not. It never
// touches sanity.config.ts or any file the site owns. The rest of the job is in
// docs/agent/studio-interface.md, "Put it in a site".
// =============================================================================
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const LIBS = [
  'editor-layout',
  'preview-outline',
  'section-editor',
  'section-hidden',
  'section-lists',
  'section-picker',
  'studio-bulk',
  'studio-collections',
  'studio-desk-nav',
  'studio-editor-polish',
  'studio-field-text',
  'studio-interface',
  'studio-interface-palette',
  'studio-launch',
  'studio-needs',
  'studio-notifications',
  'studio-palette',
  'studio-phone-preview',
  'studio-places',
  'studio-ready',
  'studio-shortcuts',
  'studio-stale',
  'studio-status',
  'studio-time-groups',
];
/** Tests with no code file of their own. */
const TESTS = ['studio-css-nested-has', 'studio-tour-anchors'];

const walk = (dir) =>
  readdirSync(join(ROOT, dir)).flatMap((n) => {
    const p = `${dir}/${n}`;
    return statSync(join(ROOT, p)).isDirectory() ? walk(p) : [p];
  });
const files = [
  ...walk('src/sanity/interface'),
  ...LIBS.flatMap((n) => [`src/lib/${n}.ts`, `src/lib/${n}.test.ts`]),
  ...TESTS.map((n) => `src/lib/${n}.test.ts`),
  // The page the bench opens, so the two cannot drift apart.
  'src/sanity/kit/harness/Harness.tsx',
  'tools/studio-bench/server.mjs',
  'tools/studio-bench/shoot.mjs',
  'tools/studio-bench/docs.mjs',
  'docs/agent/studio-interface.md',
].filter((f) => existsSync(join(ROOT, f)));

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const target = args.find((a) => !a.startsWith('--'));
if (!target || !existsSync(join(target, 'sanity.config.ts'))) {
  console.error('usage: node tools/studio-interface/copy.mjs <site folder> [--apply]');
  process.exit(1);
}
const site = resolve(target);
if (site === ROOT) throw new Error('That is the starter itself.');

const read = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
let fresh = 0;
let changed = 0;
for (const f of files) {
  const to = join(site, f);
  const same = existsSync(to) && read(to) === read(join(ROOT, f));
  if (same) continue;
  if (existsSync(to)) changed += 1;
  else fresh += 1;
  if (apply) {
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(join(ROOT, f), to);
  }
}
console.log(`${files.length} files: ${fresh} new, ${changed} different, the rest the same.`);

// What they import that the site does not have.
const missing = new Map();
const packages = JSON.parse(read(join(site, 'package.json')));
const have = { ...packages.dependencies, ...packages.devDependencies };
const lacking = new Set();
for (const f of files.filter((x) => /\.(tsx?|mjs)$/.test(x))) {
  for (const [, spec] of read(join(ROOT, f)).matchAll(/(?:from|import)\s*\(?\s*'([\w@./-]+)'/g)) {
    if (!spec.startsWith('.')) {
      if (spec.startsWith('node:')) continue;
      const name = spec
        .split('/')
        .slice(0, spec.startsWith('@') ? 2 : 1)
        .join('/');
      if (!have[name]) lacking.add(name);
      continue;
    }
    const base = posix.join(posix.dirname(f), spec);
    const hit = ['', '.ts', '.tsx', '.mjs', '/index.ts', '/index.tsx']
      .map((ext) => base + ext)
      .find((p) => existsSync(join(ROOT, p)) && statSync(join(ROOT, p)).isFile());
    if (!hit || files.includes(hit) || existsSync(join(site, hit))) continue;
    missing.set(hit, read(join(ROOT, hit)).split('\n')[0].includes('PORTABLE:'));
  }
}
for (const [f, portable] of missing)
  console.log(
    `  missing: ${f} (${portable ? 'PORTABLE, copy it too' : 'the site writes its own'})`,
  );
for (const name of lacking) console.log(`  missing package: ${name}`);
if (!existsSync(join(site, 'src/sanity/studioInterface.config.ts')))
  console.log('  to write: src/sanity/studioInterface.config.ts (the site owns it)');
console.log(
  apply ? `Copied into ${relative(process.cwd(), site) || site}.` : 'Nothing copied. Add --apply.',
);
