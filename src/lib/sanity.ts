// Foundation, edit with care
// Sanity client + image URL builder. Reads project ID / dataset / API version
// from env at build time. The site is fully prerendered (output: 'static'),
// so all Sanity reads happen at build time in Node, not in the Cloudflare runtime.
//
// Token-based reads (current default):
//   This project's dataset is configured such that anonymous queries are filtered
//   down to a subset of document types (a Sanity-side restriction we couldn't
//   surface in Manage UI — only the page singletons came through anon, every
//   collection returned empty). Passing SANITY_API_READ_TOKEN bypasses the
//   filter and reads the full dataset.
//
//   When a token is set, Sanity disables CDN caching for the request (auth
//   responses can vary by user, so CDN can't safely cache). Build-time only,
//   not a runtime hot path, so the latency is harmless.
//
// Anon fallback:
//   If SANITY_API_READ_TOKEN is missing, the client still constructs and queries
//   work for whatever the API surfaces anonymously. Useful for local-dev sanity
//   checks before the token's been wired into Cloudflare's env vars.
//
// Graceful empty-state:
//   When PUBLIC_SANITY_PROJECT_ID is absent or set to the placeholder string
//   "your-project-id", sanityFetch() short-circuits and returns the provided
//   fallback without making any network call. This lets `npm run build` succeed
//   on a fresh clone with no Sanity project configured — pages render their
//   existing empty-state fallbacks. The populated case (real project ID set)
//   works exactly as before.

import { createClient, type SanityClient } from '@sanity/client';
import { createImageUrlBuilder } from '@sanity/image-url';
// From the package ROOT, not the old `@sanity/image-url/lib/types/types` deep
// path: v2 declares `exports` and only publishes `.`, `./signed` and
// `./package.json`, so the deep import resolves at runtime through bundler
// leniency while `astro check` reports it as a missing module.
import type { SanityImageSource } from '@sanity/image-url';
import { withoutGaps } from './sanity-gaps';

const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID;
const dataset = import.meta.env.PUBLIC_SANITY_DATASET ?? 'production';
const apiVersion = import.meta.env.PUBLIC_SANITY_API_VERSION ?? '2026-05-01';
const readToken = import.meta.env.SANITY_API_READ_TOKEN as string | undefined;
const snapshotUrl = ((import.meta.env.SANITY_SNAPSHOT_URL as string | undefined) ?? '').trim();

/** Returns true when no real Sanity project has been configured. */
const PLACEHOLDER_IDS = new Set(['', 'your-project-id', 'placeholder']);
export const isSanityUnconfigured = !projectId || PLACEHOLDER_IDS.has(projectId.trim());

// Warnings below are scoped to server-only (build + SSR pass) so they don't
// leak into the browser console. The Sanity client module gets imported by
// React components (PortableText, ProjectGallery, etc) for the `urlFor`
// helper, which means the module evaluates client-side too — without this
// guard, every browser session would see the readToken warning, even though
// the token is irrelevant in the browser (it's a server-only env var).
if (import.meta.env.SSR) {
  if (isSanityUnconfigured) {
    // Soft warning — build still succeeds; pages render empty-state fallbacks.
    // Set PUBLIC_SANITY_PROJECT_ID in .env (or Cloudflare → Workers → Variables)
    // to connect a real Sanity project and populate content.
    console.warn(
      '[sanity] PUBLIC_SANITY_PROJECT_ID is not set. Build will succeed with empty content (empty-state fallbacks). Configure it in .env to connect a Sanity project.',
    );
  }

  if (!isSanityUnconfigured && !readToken) {
    // Soft warning — pages still render via fallback copy when the token is missing,
    // but collections (services, testimonials, etc.) won't populate.
    console.warn(
      '[sanity] SANITY_API_READ_TOKEN is not set. Build-time reads will use the anonymous API; collection content (services, testimonials, processSteps, faqs, projects) may render empty. Set it in .env locally and in Cloudflare → Workers → Variables (as Secret) for production builds.',
    );
  }
}

export const client: SanityClient = createClient({
  projectId: projectId || 'unconfigured',
  dataset,
  apiVersion,
  // ALWAYS the CDN (2026-09-23, ported from fbcm 897cec9). This used to be
  // `useCdn: !readToken`, on the belief that the CDN rejects a token; the API
  // CDN has accepted authenticated requests since API version 2021-03-25. With
  // a token in .env every LOCAL build read the uncached API instead: a full
  // build is several hundred queries, and a day of agent-heavy local builds
  // (parity rebuilds, Playwright webServer builds) can burn a monthly quota
  // fast, while CI (no token) stayed on the CDN the whole time. Published
  // reads through the CDN are what a static build wants anyway.
  useCdn: true,
  perspective: 'published',
  ...(readToken ? { token: readToken } : {}),
  // CI builds from a pinned content snapshot served on 127.0.0.1, never the live
  // dataset (PORTS.md card 138, scripts/snapshot.mjs): a client edit in the
  // Studio must not be able to turn CI red. Unset everywhere else, so production
  // builds, dev and scripts read the live dataset exactly as before. Inlined here
  // (not imported from scripts/) because this module also ships to the browser.
  ...(snapshotUrl
    ? { apiHost: snapshotUrl, useProjectHostname: false, useCdn: false, token: undefined }
    : {}),
});

/**
 * Guarded fetch wrapper — the single chokepoint for all Sanity data queries.
 *
 * When Sanity is unconfigured (PUBLIC_SANITY_PROJECT_ID absent or placeholder),
 * returns `fallback` immediately without any network call so the build succeeds
 * with empty-state content. When configured, forwards to `client.fetch` and
 * catches any network error, logging a warning and returning `fallback` rather
 * than crashing the build.
 *
 * All query helpers in queries.ts route through this function.
 *
 * ── WHY THE TWO EMPTY-SHAPE OVERLOADS ─────────────────────────────────────
 * Nearly every helper in queries.ts passes an EMPTY fallback: `null` for a
 * singleton that may not exist yet, `[]` for a collection that may be empty.
 * With a single signature TypeScript infers T from that argument, so those
 * calls resolve to `Promise<null>` and `Promise<never[]>`, and then every
 * property read downstream reports "does not exist on type 'never'". That is
 * not type safety, it is the type system having been handed no information:
 * `astro check` produced 163 of those errors on this repo the first time it
 * ran (2026-09-06). The GROQ shapes are not generated (typegen emits schema
 * types, and these queries are plain template literals rather than
 * `defineQuery` calls), so the honest description of what comes back is
 * "a Sanity result object", not `never`.
 *
 * The overloads say exactly that, and they leave the explicit-generic path
 * intact: `sanityFetch<MyType>(query, {}, null)` still returns `MyType | null`.
 * Making these queries genuinely typed means moving them to `defineQuery` so
 * typegen can read them, which is its own job.
 */

/** What an untyped GROQ projection returns: an object with unknown keys. */
export type SanityResult = Record<string, any>;

// Singleton with a `null` fallback: the document, or null when it is absent.
export async function sanityFetch<T = SanityResult>(
  query: string,
  params: Record<string, unknown> | undefined,
  fallback: null,
): Promise<T | null>;
// Collection with an empty-array fallback: the rows, or an empty list.
export async function sanityFetch<T = SanityResult>(
  query: string,
  params: Record<string, unknown> | undefined,
  fallback: never[],
): Promise<T[]>;
// Anything with a real fallback value keeps that value's type.
export async function sanityFetch<T>(
  query: string,
  params: Record<string, unknown> | undefined,
  fallback: T,
): Promise<T>;
export async function sanityFetch<T>(
  query: string,
  params: Record<string, unknown> = {},
  fallback: T,
): Promise<T> {
  if (isSanityUnconfigured) {
    return fallback;
  }
  try {
    // A link to a deleted document leaves a null in a list; one of those stops a build (card 245).
    return withoutGaps(await fetchWithRetry<T>(query, params));
  } catch (err) {
    // A production build must not quietly ship placeholder content: if Sanity
    // is unreachable or refusing requests (a quota block, an outage), fail the
    // build so the deploy stops and the live site keeps its last good build.
    if (import.meta.env.PROD) {
      throw new Error(`[sanity] fetch failed during a production build: ${String(err)}`);
    }
    console.warn('[sanity] fetch error (returning empty fallback):', err);
    return fallback;
  }
}

// A build makes a few hundred reads, and one of them failing on a network blip
// would otherwise publish a page as a redirect to /404 further down the
// pipeline (a static route that took a swallowed fetch error for a missing
// document). Two retries, 0.5 s then 1.5 s apart, ride out a blip; a real
// outage still fails after about 2 s and the build stops.
async function fetchWithRetry<T>(query: string, params: Record<string, unknown>): Promise<T> {
  const waits = [500, 1500];
  for (let attempt = 0; ; attempt++) {
    try {
      return await client.fetch<T>(query, params);
    } catch (err) {
      if (attempt >= waits.length) throw err;
      await new Promise((r) => setTimeout(r, waits[attempt]));
    }
  }
}

const builder = createImageUrlBuilder({
  projectId: projectId ?? 'placeholder',
  dataset,
});

export function urlFor(source: SanityImageSource | null | undefined) {
  // `null` / `undefined` are accepted so callers do not each have to guard.
  // The builder itself tolerates a missing source and produces no URL; every
  // caller already checks for an asset before rendering an <img>.
  return builder.image(source as SanityImageSource);
}

/**
 * Pull intrinsic width + height out of a Sanity image's asset ref.
 * Asset refs follow the pattern `image-{hash}-{W}x{H}-{ext}` (e.g.
 * `image-e05a4e2...-5712x4284-jpg`), so the dimensions can be extracted
 * with a single regex without an extra Sanity query.
 *
 * Returns null when the ref is missing or doesn't match — callers should
 * fall back to letting the browser size the image naturally (with a layout
 * shift) rather than fabricating dimensions.
 *
 * Used by the Portable Text image renderers to set width/height on inline
 * <img> tags, which lets the browser reserve aspect-ratio space before the
 * image loads and eliminates the CLS hit Lighthouse was flagging on
 * project + journal detail pages.
 */
export function parseSanityAssetDimensions(
  // Deliberately loose: callers pass the GROQ-projected image, whose `asset`
  // is a whole resolved asset document (and can be null on a broken ref), not
  // the two-key reference this used to name. Only `_ref` / `_id` are read.
  source: { asset?: { _ref?: string; _id?: string } | null } | null | undefined,
): { width: number; height: number } | null {
  const ref = source?.asset?._ref ?? source?.asset?._id;
  if (!ref) return null;
  const m = ref.match(/-(\d+)x(\d+)-[a-z0-9]+$/i);
  if (!m) return null;
  const width = Number(m[1]);
  const height = Number(m[2]);
  if (!width || !height) return null;
  return { width, height };
}
