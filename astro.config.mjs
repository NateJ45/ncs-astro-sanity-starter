// @ts-check
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import { execSync } from 'node:child_process';

import cloudflare from '@astrojs/cloudflare';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';
import sanity from '@sanity/astro';

import { readFile, writeFile } from 'node:fs/promises';
import {
  buildRedirectMap,
  fileStyleRedirectLines,
  prependRedirectLines,
} from './src/lib/redirects.ts';
import { dropRedirectsOverLivePages } from './src/lib/redirect-guard.ts';
import { fixSanityDedupeAlias } from './src/lib/sanity-dedupe-alias.ts';
import { studioConfigModule } from './src/lib/studio-route.ts';
import { isSitemapPage } from './src/lib/sitemap-filter.ts';
import {
  STATIC_REDIRECT_LIMIT,
  countRedirectRules,
  planShortLinks,
  renderShortLinkLines,
  todayIn,
} from './src/lib/short-links.ts';
import { RESERVED_SLUGS } from './src/lib/reservedSlugs.ts';
import { pathForDoc } from './src/sanity/urls.ts';
import { site } from './src/data/site.ts';

// The Sanity project id is PUBLIC by design: it ships in every client bundle.
// A fresh clone with no .env still builds; the Studio then shows a project-not-
// found screen until PUBLIC_SANITY_PROJECT_ID is set (see .env.example).
const SANITY_PROJECT_ID = process.env.PUBLIC_SANITY_PROJECT_ID || 'placeholder-project-id';
const SANITY_DATASET = process.env.PUBLIC_SANITY_DATASET || 'production';

// -----------------------------------------------------------------------------
// Build-time reads from Sanity (redirects + pages kept out of search)
// -----------------------------------------------------------------------------
// Both are FULLY fail-safe. Any problem - no project, no token, Sanity down, bad
// data - returns the empty answer and the build carries on exactly as it did
// before this feature existed. Neither read may ever fail a build.
//
// This runs in the Astro CONFIG, before any integration, so it cannot use
// src/lib/sanity.ts (that module reads import.meta.env, which is not populated
// yet). loadEnv is Vite's own .env reader and is already a dependency of Astro.
const configEnv = loadEnv(process.env.NODE_ENV || 'production', process.cwd(), '');
const SANITY_API_VERSION =
  process.env.PUBLIC_SANITY_API_VERSION || configEnv.PUBLIC_SANITY_API_VERSION || '2026-05-01';
const SANITY_READ_TOKEN = process.env.SANITY_API_READ_TOKEN || configEnv.SANITY_API_READ_TOKEN;
const SANITY_CONFIGURED =
  SANITY_PROJECT_ID !== 'placeholder-project-id' && SANITY_PROJECT_ID !== 'your-project-id';

/** One GROQ query against the Sanity HTTP API. Returns `fallback` on anything
 *  that is not a clean 200. */
/**
 * @template T
 * @param {string} query GROQ.
 * @param {T} fallback Returned on any non-200 or when Sanity is unconfigured.
 * @returns {Promise<T>}
 */
async function cmsQuery(query, fallback) {
  if (!SANITY_CONFIGURED) return fallback;
  try {
    // A build from a saved copy of the content reads a local server (cards 138 and 245).
    const snapshot = (process.env.SANITY_SNAPSHOT_URL ?? '').trim().replace(/\/+$/, '');
    const url =
      (snapshot || `https://${SANITY_PROJECT_ID}.api.sanity.io`) +
      `/v${SANITY_API_VERSION}` +
      `/data/query/${SANITY_DATASET}?query=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      headers:
        SANITY_READ_TOKEN && !snapshot ? { Authorization: `Bearer ${SANITY_READ_TOKEN}` } : {},
    });
    if (!res.ok) return fallback;
    const { result } = await res.json();
    return result ?? fallback;
  } catch {
    return fallback;
  }
}

// Editor-managed redirects. Each published `redirect` document becomes one entry
// in Astro's `redirects` map, which the Cloudflare adapter emits as a real
// 301/302. Most of them are filed automatically when a page's web address
// changes (src/sanity/components/slugRedirect.tsx); the shaping rules live in
// src/lib/redirects.ts so the Studio and the build agree on what a path is.
//
// The live-page guard (src/lib/redirect-guard.ts, card 22 addendum 2026-09-29):
// a redirect whose OLD address is where a published page lives NOW is dropped,
// because Cloudflare applies _redirects before it serves files and it would
// shadow the page. A rename and a rename back produces exactly that loop. The
// address of each slugged type is listed below; a repo with more slugged routes
// adds a line (the same map pathForDoc() in src/sanity/urls.ts holds). Archived
// pages are not built, so a redirect away from one is left alone.
/** @type {Record<string, (slug: string) => string>} */
const LIVE_PATH_BY_TYPE = {
  page: (slug) => `/${slug}`,
  // Left in place by `scaffold --remove journal` (it does not walk this file),
  // which is harmless: with no journalEntry documents the line matches nothing.
  journalEntry: (slug) => `/journal/${slug}`,
};
const redirectRead = await cmsQuery(
  `{
    "redirects": *[_type == "redirect" && defined(from) && defined(to)]{from,to,permanent},
    "live": *[_type in $types && defined(slug.current) && archived != true &&
              !(_id in path("drafts.**"))]{_type, "slug": slug.current}
  }`.replace('$types', JSON.stringify(Object.keys(LIVE_PATH_BY_TYPE))),
  { redirects: [], live: [] },
);
const guarded = dropRedirectsOverLivePages(
  // One the Redirect form would refuse is left out and named, never shipped (card 245).
  buildRedirectMap(
    Array.isArray(redirectRead?.redirects) ? redirectRead.redirects : [],
    (doc, why) => console.warn(`[redirects] left out "${doc.from}" to "${doc.to}": ${why}`),
  ),
  (Array.isArray(redirectRead?.live) ? redirectRead.live : []).map(
    (/** @type {{ _type: string; slug: string }} */ doc) =>
      LIVE_PATH_BY_TYPE[doc._type]?.(doc.slug) ?? null,
  ),
);
if (guarded.dropped.length) {
  console.warn(
    `[redirects] skipped ${guarded.dropped.length} redirect(s) from an address a published page lives at now: ${guarded.dropped.join(', ')}`,
  );
}
const cmsRedirects = guarded.redirects;

// FILE-STYLE REDIRECT SOURCES (PORTS.md card 160). trailingSlash 'always' makes
// Astro write "/index.htm" into _redirects as "/index.htm/", and the host only
// adds a trailing slash to extensionless paths, so the old address 404s. After
// the build (the adapter appends its rules to _redirects in the same hook) this
// puts an exact, slashless line for every such source at the top of the file.
// Covers launch redirects and editor redirects alike, since it reads the final
// map. The arithmetic and its tests are in src/lib/redirects.ts.
/** @returns {import('astro').AstroIntegration} */
function fileStyleRedirects() {
  /** @type {import('astro').AstroConfig | undefined} */
  let resolved;
  return {
    name: 'file-style-redirects',
    hooks: {
      'astro:config:done': ({ config }) => {
        resolved = config;
      },
      'astro:build:done': async ({ logger }) => {
        if (!resolved) return;
        const lines = fileStyleRedirectLines(resolved.redirects ?? {});
        if (lines.length === 0) return;
        const file = new URL('./_redirects', resolved.build.client);
        const existing = await readFile(file, 'utf8').catch(() => '');
        await writeFile(file, prependRedirectLines(existing, lines));
        logger.info(`added ${lines.length} slashless rule(s) for file-style sources`);
      },
    },
  };
}

// SHORT LINKS (PORTS.md card 171, src/lib/short-links.ts). Addresses like /spring
// that an editor makes under Pages > Short links. Read here with every page's
// address, then written by the integration below at the TOP of
// dist/client/_redirects, as "/spring" and "/spring/" (one hop either way), with
// a 302 for a temporary link or a 301 for a permanent one. Expired links (the day
// after "Last day", in site.timeZone), clashes with a page, a reserved route
// (src/lib/reservedSlugs.ts), a redirect (editor or launch, including card 160's
// file-style sources) or an older short link, and anything past the cap are
// skipped and logged. Pages always win. The Studio warns about the same clashes
// before publishing (src/sanity/schemaTypes/shortLink.ts). With no Sanity project
// cmsQuery returns the empty fallback and the integration writes nothing.
const shortLinkRead = await cmsQuery(
  `{
    "links": *[_type == "shortLink" && defined(address) && !(_id in path("drafts.**"))]{
      _id, _createdAt, address, linkKind, url, lasting, expires,
      "page": page->{_type, slug, archived}
    },
    "pages": *[_type == "page" && defined(slug.current) && !(_id in path("drafts.**"))]{
      "slug": slug.current, archived
    }
  }`,
  { links: [], pages: [] },
);
const shortLinkDocs = (Array.isArray(shortLinkRead?.links) ? shortLinkRead.links : []).map(
  (/** @type {any} */ doc) => ({
    ...doc,
    pagePath: doc.page && doc.page.archived !== true ? pathForDoc(doc.page._type, doc.page) : null,
  }),
);
/** @type {{ slug: string; archived?: boolean }[]} */
const shortLinkPages = Array.isArray(shortLinkRead?.pages) ? shortLinkRead.pages : [];

/** @returns {import('astro').AstroIntegration} */
function shortLinks() {
  /** @type {import('astro').AstroConfig | undefined} */
  let resolved;
  return {
    name: 'short-links',
    hooks: {
      'astro:config:done': ({ config }) => {
        resolved = config;
      },
      'astro:build:done': async ({ logger }) => {
        if (!resolved) return;
        const plan = planShortLinks(
          shortLinkDocs,
          {
            reserved: RESERVED_SLUGS,
            pages: shortLinkPages.filter((p) => p.archived !== true).map((p) => p.slug),
            archivedPages: shortLinkPages.filter((p) => p.archived === true).map((p) => p.slug),
            // Launch redirects and the Studio's Redirects, as the config holds them.
            redirects: Object.keys(resolved.redirects ?? {}),
          },
          todayIn(new Date(), site.timeZone),
        );
        for (const s of plan.skipped) logger.warn(`skipped /${s.address}: ${s.reason}`);
        if (plan.rules.length === 0 && shortLinkDocs.length === 0) return;
        const file = new URL('./_redirects', resolved.build.client);
        const existing = await readFile(file, 'utf8').catch(() => '');
        const next = plan.rules.length
          ? prependRedirectLines(existing, renderShortLinkLines(plan.rules))
          : existing;
        const total = countRedirectRules(next);
        // Too many never stops the build: check-deploy-files.mjs leaves out the last ones.
        if (total > STATIC_REDIRECT_LIMIT) {
          logger.warn(`${total} redirect rules; Cloudflare allows ${STATIC_REDIRECT_LIMIT}`);
        }
        if (next !== existing) await writeFile(file, next);
        logger.info(`${plan.rules.length} short link(s) written (${total} redirect rules in all)`);
      },
    },
  };
}

// Pages the editor keeps out of search. "Keep this page out of Google"
// (page.hideFromSearch) has to do two things: put a robots tag on the page
// (src/pages/[slug].astro does that) and drop the page from the sitemap, which
// is built here. Archived pages are listed too, belt and braces - they are never
// built, so no URL of theirs can reach the sitemap anyway.
const hiddenPagePaths = new Set(
  (
    await cmsQuery(
      '*[_type == "page" && defined(slug.current) && (hideFromSearch == true || archived == true)].slug.current',
      [],
    )
  )
    .filter((/** @type {unknown} */ slug) => typeof slug === 'string' && slug)
    .map((/** @type {string} */ slug) => `/${slug}`),
);

// The commit this build came from, for /build-info.json (Studio kit, PORTS.md
// card 106). Read HERE, in Node, because the route prerenders inside workerd,
// where process.env.GITHUB_SHA is not visible (the deployed file said
// "commit": null). GitHub Actions sets GITHUB_SHA; a local build asks git; no
// git (a tarball) gives null. Handed to the route as a Vite define below.
const BUILD_COMMIT = (() => {
  const sha = process.env.GITHUB_SHA || process.env.WORKERS_CI_COMMIT_SHA;
  if (sha) return sha.slice(0, 7);
  try {
    return execSync('git rev-parse --short=7 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return null;
  }
})();

// https://astro.build/config
export default defineConfig({
  // Canonical tags and the sitemap use /page/, so every internal link does too
  // (src/lib/href.ts). Without this, a no-slash link 307s to the slashed URL.
  trailingSlash: 'always',
  site: 'https://example.com',
  output: 'static',
  // 2026-08-28: no sessions anywhere in this template (there is no gated area
  // or login), so opt out. Left on, @astrojs/cloudflare v14 auto-declares a
  // "SESSION" KV binding in the generated dist/server/wrangler.json, and a KV
  // binding with no namespace id fails the deploy. A fork that adds a login
  // turns this back on and creates the namespace deliberately.
  session: false,
  // `imageService: 'compile'` tells @astrojs/cloudflare to process images
  // with Sharp at build time and ship plain static files — no Cloudflare
  // Images runtime, no per-transform fees, no Workers binding required.
  // The adapter's default would otherwise wire up the IMAGES binding which
  // is meant for SSR sites that want on-demand transforms (we don't).
  adapter: cloudflare({ imageService: 'compile' }),
  // Old address -> new address forwards, managed by the editor in the Studio and
  // read at build time above. The Cloudflare adapter turns these into real
  // 301/302s. A repo that also needs hand-written launch redirects puts them
  // BEFORE the spread, so an editor entry can correct one without a code change.
  redirects: { ...cmsRedirects },
  integrations: [
    mdx(),
    // Embedded Sanity Studio at /studio (added 2026-08-28). This is the ONE
    // studio: it rebuilds with every deploy, so it can never drift stale the
    // way a hosted *.sanity.studio deploy does. The config it loads is the
    // repo-root sanity.config.ts.
    //
    // NO studioBasePath (PORTS.md card 120): the site owns the /studio page
    // (src/pages/studio/index.astro: its title, icons and a branded splash).
    // Setting studioBasePath would also inject Sanity's own page at /studio.
    // studioConfigModule() in vite.plugins below serves the Studio its config
    // instead, exactly as the integration did (hash history, basePath "/").
    sanity({
      projectId: SANITY_PROJECT_ID,
      dataset: SANITY_DATASET,
      useCdn: false,
    }),
    sitemap({
      // /studio and /preview are Studio plumbing (SSR, noindex). The sitemap
      // only walks prerendered routes so they are mostly excluded already, but
      // the filter makes it explicit and future-proof.
      //
      // A custom page whose editor turned on "Hide this page from Google and
      // the menus" (or that is archived) drops out here too. /styleguide is a
      // real built route (Playwright loads it out of dist/client) but it is
      // the noindex design-system wall. The rules, with their test, live in
      // src/lib/sitemap-filter.ts (card 122). They match whole path segments,
      // so a custom page called "studio-tour" is no longer dropped by the
      // "/studio" rule, which the old `page.includes()` test did.
      filter: (page) => isSitemapPage(page, hiddenPagePaths),
    }),
    react(),
    fileStyleRedirects(),
    // After fileStyleRedirects, so the short links sit at the very top of _redirects.
    shortLinks(),
  ],
  vite: {
    // Never inline an asset as a data: URI (card 159). build-csp.mjs lists a hash for every inline
    // script on every page in ONE Content-Security-Policy line of dist/client/_headers, and
    // Cloudflare rejects a _headers line over 2,000 characters (the deploy fails). Vite's default
    // inlines files under 4 KB, which turned small scripts into inline ones and pushed the line
    // past the limit. 0 serves them as hashed /_astro/ files (cached a year, covered by 'self').
    // Gotcha: _vault/gotchas/cloudflare-headers-line-limit-breaks-hashed-csp.md. A unit test
    // (scripts/lib/headers-line-limit.test.mjs) fails when a built line is over the limit.
    build: { assetsInlineLimit: 0 },
    // Read by src/pages/build-info.json.ts (see BUILD_COMMIT above).
    define: { __NCS_BUILD_COMMIT__: JSON.stringify(BUILD_COMMIT) },
    // fixSanityDedupeAlias() repairs @sanity/astro's dev-only alias, which is
    // broken on Windows (it points `sanity` at a package.json FILE, so `astro
    // dev` dies with MISSING_EXPORT). It does nothing in `astro build` and on
    // macOS/Linux. Do not delete it, and do not "fix" this with
    // SANITY_ASTRO_DISABLE_MODULE_DEDUPE=1 (the Studio then fails to hydrate).
    // Full story: src/lib/sanity-dedupe-alias.ts and PORTS.md card 60.
    // studioConfigModule(): the `sanity:studio` module for /studio (see above).
    plugins: [tailwindcss(), fixSanityDedupeAlias(), studioConfigModule()],
    // @sanity/ui ships an ESM build that Vite's dependency pre-bundler
    // mis-scans on this stack (MISSING_EXPORT errors for styled-components).
    // Excluding it from pre-bundling matches presacademy's working config; it
    // is still bundled correctly by `astro build`.
    //
    // Deliberately NO custom chunking here. An `advancedChunks` group forcing
    // styled-components + @sanity/ui into one chunk was tried in presacademy on
    // 2026-08-26 (chasing a theming crash) and made things worse: merging those
    // modules changes evaluation order and broke @sanity/ui's theme init,
    // surfacing as "TypeError: Cannot read properties of undefined (reading
    // 'v2')" from inside styled-components' generateAndInjectStyles. Leave the
    // bundler's default chunking alone.
    //
    // `react/compiler-runtime` has to be INCLUDED because of that exclusion
    // (Sanity phase 2, PORTS.md card 103). @sanity/ui 4 is compiled with the
    // React Compiler and imports React's own CommonJS `react/compiler-runtime`.
    // An excluded package's imports are served raw, so without this the dev
    // Studio fails to hydrate with "react/compiler-runtime.js does not provide
    // an export named 'c'". @sanity/astro only includes the older
    // `react-compiler-runtime` package. Dev only; `astro build` is unaffected.
    optimizeDeps: {
      exclude: ['@sanity/ui', 'styled-components'],
      include: ['react/compiler-runtime'],
    },
    environments: {
      // A MID-REQUEST OPTIMIZER RELOAD BREAKS REACT SSR IN `astro dev`, AND THESE
      // TWO ARE WHAT TRIGGERED IT (PORTS.md card 63). Both are discovered by
      // Vite's dep scanner DURING the first render rather than at startup, so
      // the optimizer re-bundles and reloads the module graph mid-flight.
      // react-dom/server is then holding a React from the previous pass, its
      // hook dispatcher reads null, and EVERY island fails to server-render:
      // "Invalid hook call" followed by "Cannot read properties of null
      // (reading 'useState')". The page still answers 200, so it looks like a
      // component bug, not a build one. Upstream: withastro/astro#17834, fixed
      // in @astrojs/cloudflare past 14.2.4 (we pin 14.4.11; see CLAUDE.md rule 8).
      // Listing them here does the same job at startup, with no version move.
      //
      // Measured on this repo, one cold request to / (JSON logging, which is
      // what `astro dev` does under an agent or `--background`):
      //   without this block   2 optimizer reloads, 17 dispatcher warnings, 7 TypeErrors
      //   with it              0 reloads,            0 TypeErrors, 1-3 warnings
      // (the leftover warnings still render correct HTML. Stone Steps also
      // pre-bundles react for the `astro` environment; that block is not in the
      // gotcha this one ports, so it is NOT here.)
      // Remove it when the adapter pin moves, and check those numbers again.
      // Dev only; `astro build` does not run the optimizer.
      ssr: {
        optimizeDeps: {
          include: ['astro/app/manifest', 'astro/logger/json'],
        },
      },
    },
    // -----------------------------------------------------------------------
    // ONE module instance per package
    // -----------------------------------------------------------------------
    // The studio now lives in this package (the nested studio/ package was
    // folded in 2026-08-28), so there is only one node_modules tree and this is
    // belt-and-braces rather than the load-bearing fix it was in presacademy.
    // Keep it anyway: it is cheap, and it also protects against a fork adding a
    // second resolution root. Two instances of styled-components means two
    // React contexts, and the ThemeProvider mounted by one is invisible to
    // useTheme in the other, which kills the signed-in Studio while leaving the
    // login screen (core code only) working.
    //
    // @sanity/icons is deliberately NOT here. Since Sanity phase 2 (PORTS.md
    // card 103) every package wants v5 and npm hoists a single copy anyway, and
    // icons are stateless SVG components with no React context, so a second
    // copy would be harmless. On the phase-1 set, where core wanted v5 and the
    // hoisted copy was 3.8, deduping them broke the build (CogIcon).
    //
    // Verify after any Sanity dependency work:
    //   grep -l "errors.md#" dist/client/_astro/*.js   # must list ONE file
    resolve: {
      dedupe: [
        'react',
        'react-dom',
        'react-is',
        'styled-components',
        '@sanity/ui',
        '@sanity/client',
        'sanity',
        'rxjs',
      ],
    },
  },
  // NOTE: A previous attempt at `security.csp` shipped a hash-based CSP
  // meta tag. It got past Lighthouse's csp-xss check on paper, but Astro
  // missed at least one runtime-generated inline script (probably from
  // ClientRouter view-transitions) and one inline style, which the browser
  // then blocked — breaking theme bootstrap and various islands. The
  // current `public/_headers` carries a `frame-ancestors` CSP for the
  // Sanity iframe-pane preview, which is enough for the actual security
  // surface. Re-enabling a full CSP needs an audit of every inline script
  // (incl. ClientRouter's runtime scripts), or a switch to a nonce-based
  // SSR strategy. Not worth chasing for the cookie/csp-xss informational
  // warnings — our Lighthouse runs already score Best Practices 100.
});
