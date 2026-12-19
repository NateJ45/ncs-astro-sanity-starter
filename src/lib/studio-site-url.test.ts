// The Studio's links to the website never point at somebody's own computer (card 247).
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { site } from '../data/site.ts';

const NAMES = ['SANITY_STUDIO_PREVIEW_URL', 'PUBLIC_SITE_URL'];
const before = NAMES.map((n) => process.env[n]);
const world = globalThis as { window?: unknown };
let turn = 0;
/** The address is worked out once, when the module loads, so each test loads a fresh copy. */
async function load(): Promise<string> {
  turn += 1;
  const fresh = new URL(`../sanity/urls.ts?turn=${turn}`, import.meta.url).href;
  return ((await import(fresh)) as { SITE_URL_FOR_PREVIEW: string }).SITE_URL_FOR_PREVIEW;
}
function clear() {
  for (const n of NAMES) delete process.env[n];
  delete world.window;
}
afterEach(() => {
  clear();
  NAMES.forEach((n, i) => {
    if (before[i] !== undefined) process.env[n] = before[i];
  });
});

test('in a browser it is the address the Studio is open at', async () => {
  clear();
  world.window = { location: { origin: 'https://www.example.org' } };
  assert.equal(await load(), 'https://www.example.org');
});

test('outside a browser it is the address of the site, not localhost', async () => {
  clear();
  const url = await load();
  assert.equal(url, site.url);
  assert.doesNotMatch(url, /localhost/);
});

test('a setting wins over both', async () => {
  clear();
  world.window = { location: { origin: 'https://www.example.org' } };
  process.env.SANITY_STUDIO_PREVIEW_URL = 'https://preview.example.org';
  assert.equal(await load(), 'https://preview.example.org');
});
