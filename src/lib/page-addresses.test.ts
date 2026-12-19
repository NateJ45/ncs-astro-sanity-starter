// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// The Checkup knows every page this website has (PORTS.md card 248)
// =============================================================================
// The Checkup calls a typed link broken when no page has that address. It cannot see
// src/pages, so src/sanity/page-addresses.ts tells it. On fbc-auburn that list left events
// out, and a good link to an event was reported as "not on the website". This test reads
// src/pages and names every page the list does not know. A site without the list is skipped:
// it does not use that check.
// =============================================================================

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const LIST = new URL('../sanity/page-addresses.ts', import.meta.url);
const PAGES = new URL('../pages/', import.meta.url);

/** Not for visitors to be linked to, on every site. */
const NEVER = /^(404|api|email|kit-harness|preview|studio|style-?guide)(\/|$)/;

/** "events/[slug]" -> its folder "/events/"; "about" -> the page "/about/". Files such as feeds are left out. */
function pagesOf(files: string[]): { fixed: string[]; perDocument: string[] } {
  const fixed = new Set<string>();
  const perDocument = new Set<string>();
  for (const raw of files) {
    const file = raw.replace(/\\/g, '/');
    if (!file.endsWith('.astro')) continue;
    const route = file.replace(/\.astro$/, '').replace(/(^|\/)index$/, '');
    if (NEVER.test(route)) continue;
    const at = route.indexOf('[');
    if (at < 0) fixed.add(route ? `/${route}/` : '/');
    else {
      const folder = `/${route.slice(0, at)}`;
      // [...rest] answers the folder itself as well.
      if (route.startsWith('[...', at) && folder !== '/') fixed.add(folder);
      perDocument.add(folder);
    }
  }
  return { fixed: [...fixed].sort(), perDocument: [...perDocument].sort() };
}

describe('the addresses the Checkup knows', () => {
  it('reads src/pages the way Astro does', () => {
    assert.deepEqual(
      pagesOf([
        'index.astro',
        'about.astro',
        'events\\[slug].astro',
        'search/[...search].astro',
        'sunday.ics.ts',
        'studio/index.astro',
        '404.astro',
      ]),
      { fixed: ['/', '/about/', '/search/'], perDocument: ['/events/', '/search/'] },
    );
  });

  it(
    'has every page in src/pages',
    { skip: !existsSync(LIST) && 'no page-addresses.ts' },
    async () => {
      const { FIXED_PAGES, PAGE_ROUTES, NOT_FOR_LINKS } = (await import(LIST.href)) as {
        FIXED_PAGES: string[];
        PAGE_ROUTES: Record<string, (slug: string) => string>;
        NOT_FOR_LINKS: Record<string, string>;
      };
      const { fixed, perDocument } = pagesOf(
        readdirSync(PAGES, { recursive: true, encoding: 'utf8' }),
      );
      const folders = new Set(
        Object.values(PAGE_ROUTES).map((route) => route('x').replace(/x\/?$/, '')),
      );
      const missing = [
        ...fixed.filter((p) => !FIXED_PAGES.includes(p) && !NOT_FOR_LINKS[p]),
        ...perDocument
          .filter((p) => !folders.has(p) && !NOT_FOR_LINKS[p] && !NOT_FOR_LINKS[`${p}*`])
          .map((p) => `${p}*`),
      ];
      assert.deepEqual(
        missing,
        [],
        'Add each to FIXED_PAGES, or to PAGE_ROUTES when it ends in * (a page per document), in src/sanity/page-addresses.ts. Or to NOT_FOR_LINKS with the reason.',
      );
      for (const [path, why] of Object.entries(NOT_FOR_LINKS))
        assert.ok(why.trim(), `${path} in NOT_FOR_LINKS needs a reason`);
    },
  );

  it(
    'and kit.config.ts uses that one list for both checks',
    { skip: !existsSync(LIST) && 'no page-addresses.ts' },
    () => {
      const config = readFileSync(new URL('../sanity/kit.config.ts', import.meta.url), 'utf8');
      assert.match(config, /fixedPaths: FIXED_PAGES\b/);
      assert.equal(config.match(/\broutes: PAGE_ROUTES\b/g)?.length, 2);
    },
  );
});
