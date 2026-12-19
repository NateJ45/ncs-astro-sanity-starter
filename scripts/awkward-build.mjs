// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// =============================================================================
// awkward-build.mjs - one build from the worst content we can think of (card 245)
// =============================================================================
// CI builds from fixed, tidy content, so nothing there could show that one odd entry would stop
// a real build. This makes odd content from the site's OWN schema and runs `npm run build` on it:
//   - every type with an address, at addresses with spaces, capitals, emoji, quotes, slashes;
//   - every section with nothing filled in; a page with no sections; very long text;
//   - a photo whose file was deleted, and links to pages that are gone;
//   - redirects with spaces, a loop, two for one address, no destination; broken short links.
// It fails when the build fails, or when Cloudflare would refuse the _redirects or _headers.
//
//   node scripts/awkward-build.mjs            (writes dist/, like any build)
//   node scripts/awkward-build.mjs --only journalEntry     (to find which type broke it)
//
// No network and no Sanity project: the content is served from this process (snapshot.mjs).
// =============================================================================
import { spawn } from 'node:child_process';
import { globSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { cleanHeaders, cleanRedirects } from '../src/lib/deploy-files.ts';
import { registerSchemaHooks } from './lib/load-schema.mjs';
import { createSnapshotServer, listen } from './snapshot.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const only = process.argv.includes('--only')
  ? process.argv[process.argv.indexOf('--only') + 1]
  : '';

export const ADDRESSES = [
  'Christmas Eve 2026',
  'Christmas_Eve_2026',
  '🎄',
  'the "best" one',
  "o'brien",
  'one/two',
  'what?',
  '50% off',
  '#1',
  '..',
  '[slug]',
  'cafe\u0301',
  'x'.repeat(300),
  'plain',
  'plain',
];
const LONG = `Very long "text" with <b>tags</b>, an emoji 🎄 and a % sign. ${'Word '.repeat(1500)}`;
const GONE_PHOTO = {
  _type: 'image',
  asset: { _type: 'reference', _ref: 'image-0000000000000000000000000000000000000000-800x600-jpg' },
};

/** A value of the right type and the wrong sort: very long, or pointing at something deleted. */
function awkwardValue(field, types, depth = 0) {
  const type = types.get(field.type) ?? field;
  const base = type.type === 'document' || !types.has(field.type) ? field.type : type.type;
  const listed = field.options?.list ?? type.options?.list;
  if (Array.isArray(listed) && base === 'string') return listed[0]?.value ?? listed[0];
  if (['string', 'text'].includes(base)) return LONG;
  if (base === 'url') return 'https://example.org/?q=a%20b&c="d"';
  if (base === 'number') return -1;
  if (base === 'boolean') return true;
  if (base === 'datetime') return '2026-12-19T12:00:00Z';
  if (base === 'date') return '2026-12-19';
  if (base === 'reference') return { _type: 'reference', _ref: 'a-document-that-was-deleted' };
  if (base === 'image') return { ...GONE_PHOTO };
  if (base === 'slug') return { _type: 'slug', current: 'plain' };
  if (base === 'object' && depth < 3) {
    const out = { _type: field.type };
    for (const f of field.fields ?? type.fields ?? []) {
      const v = awkwardValue(f, types, depth + 1);
      if (v !== undefined) out[f.name] = v;
    }
    return out;
  }
  if (base === 'array' && depth < 3) {
    const members = field.of ?? type.of ?? [];
    if (members.some((m) => m.type === 'block')) {
      return [
        {
          _type: 'block',
          _key: 'b',
          style: 'h2',
          markDefs: [],
          children: [{ _type: 'span', _key: 's', text: LONG, marks: ['gone'] }],
        },
        { _type: 'block', _key: 'c' },
      ];
    }
    return members.slice(0, 40).map((m, i) => {
      const v = awkwardValue(m, types, depth + 1);
      return v && typeof v === 'object' && !Array.isArray(v)
        ? { ...v, ...(types.has(m.type) ? { _type: m.name ?? m.type } : {}), _key: `k${i}` }
        : v;
    });
  }
  return undefined;
}

/** The whole awkward dataset, from the schema. */
export function awkwardDocuments(schemaTypes) {
  const types = new Map(schemaTypes.map((t) => [t.name, t]));
  const docs = [];
  const add = (type, id, more) =>
    docs.push({
      _id: `${type}-${id}`,
      _type: type,
      _rev: 'r',
      _createdAt: '2026-12-19T12:00:00Z',
      _updatedAt: '2026-12-19T12:00:00Z',
      ...more,
    });

  for (const type of schemaTypes) {
    if (type.type !== 'document') continue;
    if (only && type.name !== only) continue;
    const slug = (type.fields ?? []).find((f) => f.name === 'slug');
    const full = awkwardValue({ ...type, type: 'object' }, types);
    delete full._type;
    for (const flag of ['archived', 'hideFromSearch']) delete full[flag];
    if (!slug) {
      // The one-off pages, the settings and the lists: one full document each, at its own id.
      if (!['redirect', 'shortLink'].includes(type.name))
        add(type.name, 'full', { ...full, _id: type.name });
      continue;
    }
    const at = (current) => ({ slug: slug.type === 'slug' ? { _type: 'slug', current } : current });
    ADDRESSES.forEach((address, i) => add(type.name, `a${i}`, at(address)));
    add(type.name, 'no-slug', {});
    add(type.name, 'empty-slug', { slug: { _type: 'slug' } });

    add(type.name, 'full', { ...full, ...at('very-long-text') });

    // Every section there is, with nothing in it, then a page with none.
    for (const f of type.fields) {
      if (f.type !== 'array' || !(f.of ?? []).some((m) => types.get(m.type)?.type === 'object'))
        continue;
      const empty = f.of.map((m, i) => ({ _type: m.name ?? m.type, _key: `e${i}` }));
      add(type.name, `empty-${f.name}`, {
        title: 'Empty sections',
        ...at(`empty-${f.name.toLowerCase()}`),
        [f.name]: empty,
      });
      add(type.name, `none-${f.name}`, {
        title: 'No sections',
        ...at(`none-${f.name.toLowerCase()}`),
        [f.name]: [],
      });
    }
  }

  const redirects = [
    ['/post/Christmas Eve 2026', '/post/Christmas_Eve_2026'],
    ['/fine', '/contact'],
    ['/loop-a', '/loop-b'],
    ['/loop-b', '/loop-a'],
    ['/twice', '/contact'],
    ['/twice/', '/about'],
    ['/plain', '/elsewhere'],
    ['/🎄-old', '/contact'],
    ['/a"quote', '/contact'],
    ['/50% off', '/contact'],
    ['/50%', '/contact'],
    ['/[slug]', '/contact'],
    ['/', '/contact'],
    ['/http', 'http://example.org'],
    ['/away', 'https://example.org/a b'],
    ['/long', `/${'x'.repeat(1200)}`],
    ['no-slash', 'contact'],
    ['/old.htm', '/contact'],
    ['/nowhere', undefined],
    [undefined, '/contact'],
    [7, {}],
  ];
  if (types.has('redirect'))
    redirects.forEach(([from, to], i) =>
      add('redirect', `${i}`, { from, to, permanent: i % 2 === 0 }),
    );
  if (types.has('shortLink')) {
    const links = [
      { address: 'spring', linkKind: 'url', url: 'https://example.org' },
      { address: 'Spring Fair!', linkKind: 'url', url: 'https://example.org' },
      { address: 'plain-http', linkKind: 'url', url: 'http://example.org' },
      { address: 'spaced', linkKind: 'url', url: 'https://example.org/a b' },
      { address: 'gone', linkKind: 'page', page: { _type: 'reference', _ref: 'deleted' } },
      { address: 'contact', linkKind: 'url', url: 'https://example.org' },
      { address: 7 },
      {},
    ];
    links.forEach((l, i) => add('shortLink', `${i}`, l));
  }
  return docs;
}

async function main() {
  registerSchemaHooks(ROOT);
  const index = process.env.SANITY_SCHEMA_INDEX || 'src/sanity/schemaTypes/index.ts';
  const schema = await import(pathToFileURL(resolve(ROOT, index)).href);
  const docs = awkwardDocuments(schema[process.env.SANITY_SCHEMA_EXPORT || 'schemaTypes']);
  const { server, url } = await listen(createSnapshotServer(docs));
  console.log(`awkward-build: ${docs.length} awkward documents at ${url}`);

  const child = spawn('npm', ['run', 'build'], {
    cwd: ROOT,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: {
      ...process.env,
      PUBLIC_SANITY_PROJECT_ID: 'awkward0',
      PUBLIC_SANITY_DATASET: 'production',
      SANITY_SNAPSHOT_URL: url,
    },
  });
  const code = await new Promise((ok) => {
    child.on('exit', (c) => ok(c ?? 1));
    child.on('error', () => ok(1));
  });
  server.closeAllConnections();
  server.close();
  if (code)
    throw new Error('the build stopped. One odd entry would do the same to the real website.');

  const read = (name) => readFileSync(resolve(ROOT, 'dist/client', name), 'utf8');
  const bad = [
    ...cleanRedirects(read('_redirects')).removed,
    ...cleanHeaders(read('_headers')).removed,
  ];
  if (bad.length) {
    throw new Error(
      `Cloudflare would refuse ${bad.map((b) => `"${b.text.slice(0, 120)}" (${b.why})`).join(', ')}. Is check-deploy-files.mjs the last step of the build?`,
    );
  }
  // Entries with no title are in the content above: each page still needs a real one.
  const untitled = globSync('dist/client/**/*.html', { cwd: ROOT }).filter((file) => {
    const title = /<title>([^<]*)<\/title>/.exec(readFileSync(resolve(ROOT, file), 'utf8'))?.[1];
    return title !== undefined && /^\s*$|^(null|undefined)\b/.test(title);
  });
  if (untitled.length) {
    throw new Error(
      `${untitled.length} page(s) have an empty or "null" title, such as ${untitled[0]}. Use firstText() from src/lib/page-title.ts.`,
    );
  }
  // Only a site with a `redirect` type had the good one to lose (card 248).
  if (
    docs.some((d) => d._type === 'redirect') &&
    !/^\/fine\/?\s+\/contact/m.test(read('_redirects'))
  ) {
    throw new Error('the good redirect (/fine to /contact) was lost along with the bad ones.');
  }
  console.log('awkward-build: the build finished, and Cloudflare would take its files.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(`awkward-build: ${err.message}`);
    process.exit(1);
  });
}
