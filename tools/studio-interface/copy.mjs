#!/usr/bin/env node
// Foundation, edit with care
// =============================================================================
// Copy the Studio interface and the Site Guide (PORTS.md cards 241, 242 and 244) into a site
// =============================================================================
//   node tools/studio-interface/copy.mjs ../../clients/some-site            # only says what it would do
//   node tools/studio-interface/copy.mjs ../../clients/some-site --apply    # copies
//
// Run it from a starter checkout that is on the latest main. It copies the PORTABLE files byte for
// byte, removes the shared files that card 242 retired, and then reads every import in them: a file the site lacks is listed, with "copy it too"
// when the starter's copy is PORTABLE and "the site writes its own" when it is not. It never
// touches sanity.config.ts or any file the site owns; what is left to change there is listed at the end. The rest of the job is in
// docs/agent/studio-interface.md, "Put it in a site".
// =============================================================================
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const LIBS = [
  'editor-layout',
  'guide-glossary',
  'guide-wiki',
  'preview-menu',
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
  'studio-home',
  'studio-interface',
  'studio-interface-palette',
  'studio-kit',
  'studio-large-art', // card 249
  'studio-launch',
  'studio-look',
  'studio-motion',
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
  'studio-tour',
];
/** Tests with no code file of their own. */
const TESTS = [
  'guide-wording',
  'page-addresses',
  'no-scheduled-publishing', // card 247
  'studio-css-nested-has',
  'studio-tour-anchors',
];
/** The Site Guide (card 242) and the kit files it changed. */
const GUIDE_FILES = [
  'src/lib/studio-glossary.ts', // the words every Studio shares (card 243)
  'src/lib/studio-words.ts', // what guide-wording.test.ts reads the Studio's labels with
  'src/sanity/kit/FieldGuide.tsx',
  'src/sanity/kit/GuideTool.tsx',
  'src/sanity/kit/HelpPanel.tsx',
  'src/sanity/kit/HomeTool.tsx',
  'src/sanity/kit/index.tsx',
  'src/sanity/kit/shared.tsx',
  'src/sanity/kit/types.ts',
  'src/sanity/kit/trash.tsx',
  'src/sanity/pageOps.ts',
  'src/sanity/workflow/MessagesTool.tsx',
  'scripts/lib/studio-media.mjs',
  'scripts/lib/studio-media.test.mjs',
  'tools/studio-media/session.mjs',
  'tools/guide-shots/capture.mjs',
  'public/guide-shots/example-editor.svg',
  'docs/agent/studio-guides.md',
];
/** One bad address can never stop a site updating (card 245). */
const ADDRESS_FILES = [
  ...[
    'web-address',
    'deploy-files',
    'sanity-gaps',
    'studio-checkup-addresses',
    'page-title',
  ].flatMap((n) => [`src/lib/${n}.ts`, `src/lib/${n}.test.ts`]),
  'src/sanity/addressRule.ts',
  'scripts/check-deploy-files.mjs',
  'scripts/awkward-build.mjs',
  'scripts/lib/address-rule.test.mjs',
];
/** Shared files cards 242 and 247 retired. The starter no longer has them, so a site's copy must go too. */
const RETIRED = [
  'src/lib/guide-videos.ts',
  'src/lib/guide-videos.test.ts',
  'src/sanity/kit/GuideVideos.tsx',
  'src/sanity/kit/guide/GuideIndex.tsx',
  'tools/tutorial-videos/record.mjs',
  'tools/tutorial-videos/checkframes.mjs',
  // Scheduled publishing (card 247).
  'src/sanity/schemaTypes/_publishAt.ts',
  'scripts/publish-due.mjs',
  '.github/workflows/publish-due.yml',
];
/** Copied only over a shared copy the site already has: a site may write its own. */
const IF_PRESENT = [
  'src/sanity/guides/phoneGuides.ts',
  'src/lib/studio-guides.test.ts',
  'src/lib/redirects.ts',
  'src/lib/redirects.test.ts',
  'src/lib/short-links.ts',
  'src/lib/short-links.test.ts',
  'src/sanity/components/slugRedirect.tsx',
  'scripts/build-csp.mjs',
  // Card 246: one list of exempt pictures. Card 247: scheduled publishing taken out.
  'src/lib/studio-checkup.ts',
  'src/sanity/kit/HomeCards.tsx',
  'src/sanity/kit/harness/Surfaces.tsx',
  'src/sanity/kit/QuickUpdateTool.tsx',
  'src/sanity/kit/StudioTour.tsx',
  'src/sanity/kit/emptyList.tsx',
  'src/sanity/kit/ui/surfaces.tsx',
  'src/lib/studio-quick-jobs.ts',
  'src/lib/studio-quick-jobs.test.ts',
  'src/sanity/mail/MailHome.tsx',
  'src/sanity/mail/index.tsx',
  'src/sanity/mail/rsvpData.ts',
  'scripts/audit-studio.mjs',
  'scripts/change-note.mjs',
  'scripts/lib/write-gate.mjs',
  'docs/agent/studio-kit.md',
];

const walk = (dir) =>
  readdirSync(join(ROOT, dir)).flatMap((n) => {
    const p = `${dir}/${n}`;
    return statSync(join(ROOT, p)).isDirectory() ? walk(p) : [p];
  });
const files = [
  ...walk('src/sanity/interface'),
  ...LIBS.flatMap((n) => [`src/lib/${n}.ts`, `src/lib/${n}.test.ts`]),
  ...TESTS.map((n) => `src/lib/${n}.test.ts`),
  ...walk('src/sanity/kit/guide'),
  ...GUIDE_FILES,
  ...ADDRESS_FILES,
  'src/sanity/LargeArt.tsx', // card 249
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
for (const f of IF_PRESENT)
  if (existsSync(join(site, f)) && read(join(site, f)).split('\n')[0].includes('PORTABLE:'))
    files.push(f);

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
// The guide screens read the site's own words (card 243). A site without any gets an empty list.
const GLOSSARY = 'src/sanity/guides/glossary.ts';
if (!existsSync(join(site, GLOSSARY))) {
  console.log(`  ${apply ? 'written' : 'to write'}: ${GLOSSARY}, empty (the site owns it)`);
  if (apply) {
    const list = /GLOSSARY: GlossaryEntry\[\] = \[[\s\S]*?\n\];/;
    writeFileSync(
      join(site, GLOSSARY),
      read(join(ROOT, GLOSSARY)).replace(list, 'GLOSSARY: GlossaryEntry[] = [];'),
    );
  }
}
for (const f of RETIRED) {
  if (!existsSync(join(site, f))) continue;
  console.log(`  ${apply ? 'removed' : 'to remove'}: ${f} (retired)`);
  if (apply) rmSync(join(site, f));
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
      if (!have[name] && !(name === 'playwright' && have['@playwright/test'])) lacking.add(name);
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

// What card 242 leaves for the site to change in files it owns.
const own = (f, test, say) => {
  if (existsSync(join(site, f)) && test.test(read(join(site, f))))
    console.log(`  yours: ${f}: ${say}`);
};
for (const f of ['src/sanity/guides/videos.ts', 'public/guide-videos', 'tools/tutorial-videos'])
  if (existsSync(join(site, f))) console.log(`  yours: delete ${f} (nothing reads it now)`);
own(
  'src/sanity/studio-tours.ts',
  /anchor: '(guide-videos|home-videos)'/,
  'a tour stop points at the clips, which are gone',
);
own('src/sanity/studioInterface.config.ts', /'videos'/, "take 'videos' out of home.cards");
own('src/sanity/kit.config.ts', /^(?![\s\S]*\bstart:)/, 'add guide.start, the pages to read first');
// What card 247 leaves: every line of the site's own that still names scheduled publishing.
const SCHEDULED =
  /\bpublishAt\b|\bpublishAtField\b|PUBLISH_AT_GROUP|publish-due|guide:publish-later|(?:guide|slug): 'publish-later'|Publish automatically at|comingUp:|kind: 'schedule'/;
const siteFiles = (path) => {
  const full = join(site, path);
  if (!existsSync(full)) return [];
  if (!statSync(full).isDirectory()) return [path];
  return readdirSync(full).flatMap((n) => siteFiles(`${path}/${n}`));
};
for (const f of ['src', 'scripts/lib/write-gate.test.mjs', 'sanity.config.ts', 'package.json']
  .flatMap(siteFiles)
  .filter((x) => /\.(tsx?|mjs|json|astro)$/.test(x) && !x.endsWith('sanity.types.ts'))) {
  if (files.includes(f) || RETIRED.includes(f)) continue;
  const at = read(join(site, f))
    .split('\n')
    .flatMap((line, i) => (SCHEDULED.test(line) ? [i + 1] : []));
  if (at.length)
    console.log(`  yours: ${f}:${at.join(',')}: take scheduled publishing out (card 247)`);
}
own('src/sanity/studioInterface.config.ts', /'coming'/, "take 'coming' out of home.cards");
// What card 245 leaves.
const lacks = (f, test, say) => {
  if (existsSync(join(site, f)) && !test.test(read(join(site, f))))
    console.log(`  yours: ${f}: ${say}`);
};
lacks(
  'package.json',
  /check-deploy-files\.mjs"/,
  'make check-deploy-files.mjs the last step of build',
);
lacks('package.json', /"test:awkward"/, 'add test:awkward (PORTS.md card 245)');
lacks('.github/workflows/ci.yml', /test:awkward/, 'run test:awkward in the static checks job');
lacks('src/lib/sanity.ts', /withoutGaps/, 'pass what sanityFetch returns through withoutGaps');
lacks('astro.config.mjs', /SANITY_SNAPSHOT_URL/, 'read SANITY_SNAPSHOT_URL where it asks Sanity');
lacks('src/sanity/kit.config.ts', /addressRules/, 'register addressRules');
lacks(
  'src/sanity/schemaTypes/redirect.ts',
  /redirectFromProblem/,
  'use the shared redirect checks',
);
for (const f of IF_PRESENT)
  if (existsSync(join(site, f)) && !files.includes(f) && existsSync(join(ROOT, f)))
    console.log(`  yours: ${f}: the site has its own version; compare it with the starter's`);
for (const f of ['content.ts', 'types.ts'])
  own(
    `src/sanity/guides/${f}`,
    /\bvideo\??:|kind: 'video'|across: true|kind: 'h2'/,
    "has clip fields; type the blocks as KitGuideBlock, add 'checked?' and rewrite the guides",
  );
console.log(
  apply ? `Copied into ${relative(process.cwd(), site) || site}.` : 'Nothing copied. Add --apply.',
);
