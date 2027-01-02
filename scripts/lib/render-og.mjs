// PORTABLE: canonical copy
// ncs-astro-sanity-starter is the library of record for this file.
// =============================================================================
// The share card renderer
// =============================================================================
// One 1200x630 card. Used by generate-og-default.mjs (the single fallback,
// a committed PNG) and, through the site's scripts/lib/og-card.mjs, by
// build-og-cards.mjs, which draws every page's card at build time (PORTS.md
// card 169; ogCardHtml + renderOgHtml below).
//
// -----------------------------------------------------------------------------
// WHY A BROWSER AND NOT SHARP'S TEXT RENDERER
// -----------------------------------------------------------------------------
// This drew through sharp's Pango bindings until 2026-09-13, and its own header
// admitted the consequence: "Pango falls back to a system serif if Libre
// Baskerville isn't installed on the build machine." That is not an edge case,
// it is the normal case. Pango resolves fonts through FONTCONFIG, which knows
// about fonts INSTALLED ON THE MACHINE and nothing about node_modules, and every
// project in this family loads its faces from @fontsource packages. So the card
// was set in whatever serif the build box happened to have, on every build, on
// every fork, and the one thing a share card has to carry is the brand.
//
// A headless browser can @font-face the real woff2 straight out of node_modules,
// which is the whole reason for the swap. Playwright is already a devDependency
// because the test suite needs it.
//
// og-default.png is committed (`npm run og`). The per-page cards are drawn
// during `npm run build` (card 169), so getBrowser() tries Playwright's own
// Chromium first, then the machine's Chrome or Edge (a GitHub runner has
// Chrome), and with none it throws "No browser ...", which build-og-cards.mjs
// turns into og-default.png for those pages: a build never fails for a card.
//
// -----------------------------------------------------------------------------
// THE CARD IS A THUMBNAIL FIRST
// -----------------------------------------------------------------------------
// It is usually seen about 300px wide in a feed, so the wordmark is large, the
// tagline is three lines at most, and nothing depends on small type being
// readable. Keep it that way when a project restyles this.
//
// A site never edits the DEFAULTS below: this file is PORTABLE. Its brand goes
// in through the `theme` option, which both OG generators fill from the
// site's own scripts/og-theme.mjs (written by `apply-brand`; PORTS.md card 104).
// =============================================================================

import { mkdirSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '../..');

const DEFAULTS = {
  width: 1200,
  height: 630,
  bg: '#FBFBFA', // Paper
  primary: '#586577', // Slate
  primaryDark: '#434E5C', // Slate Dark
  accent: '#2A2D31', // Ink
  taupe: '#AAB0B8', // Cool Gray
  fontDisplay: 'Libre Baskerville, Georgia, Cambria, Times New Roman, serif',
};

/**
 * Find the real font file behind a @fontsource import, so it can be embedded.
 *
 * `brand.config.json` already names the imports the site loads
 * ("@fontsource/libre-baskerville/400.css", "@fontsource-variable/inter"), and
 * that is the only place this has to be written down. Returns null when the
 * package is not installed, and the caller falls back to the CSS stack: a card
 * in the wrong serif is worse than one in the right serif, but much better than
 * no card at all.
 */
function findFontFile(importSpecifier) {
  const m = /^(@fontsource(?:-variable)?\/[^/]+)(?:\/(.+))?$/.exec(importSpecifier);
  if (!m) return null;
  const [, pkg, rest] = m;
  const dir = resolve(root, 'node_modules', pkg, 'files');
  let files;
  try {
    files = readdirSync(dir).filter((f) => f.endsWith('.woff2'));
  } catch {
    return null;
  }
  if (files.length === 0) return null;

  const weight = /(\d{3})/.exec(rest ?? '')?.[1];
  return resolve(dir, pickFontFile(files, weight));
}

/**
 * The best woff2 of a package for a card. "latin" means the basic Latin file:
 * "-latin-ext-" also contains "-latin-", and that file has no a-z, so a tie
 * between the two drew every card in the fallback serif (PORTS.md card 250).
 */
export function pickFontFile(files, weight) {
  const score = (f) => {
    let s = 0;
    if (/-latin-(?!ext-)/.test(f)) s += 8; // latin before latin-ext and the rest
    if (f.includes('-normal')) s += 4; // upright before italic
    if (weight && f.includes(`-${weight}-`)) s += 2;
    if (f.includes('-wght-')) s += 1; // a variable file covers every weight
    return s;
  };
  return files.slice().sort((a, b) => score(b) - score(a))[0];
}

/** The display face, as a data: URI, or null if it cannot be found. */
function displayFontUri() {
  let brand;
  try {
    brand = JSON.parse(readFileSync(resolve(root, 'brand/brand.config.json'), 'utf8'));
  } catch {
    return null;
  }
  for (const spec of brand?.fonts?.display?.imports ?? []) {
    const file = findFontFile(spec);
    if (file) return `data:font/woff2;base64,${readFileSync(file).toString('base64')}`;
  }
  return null;
}

const FONT_URI = displayFontUri();
if (!FONT_URI) {
  console.warn(
    '[render-og] No @fontsource display file found; falling back to the CSS stack. ' +
      'Check brand.config.json fonts.display.imports and that the package is installed.',
  );
}

/** Escape a string for safe interpolation into the card's markup. */
const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * Wrap a string to roughly N characters per line on word boundaries. Kept from
 * the Pango version: the browser could wrap this itself, but an explicit line
 * count is what guarantees the card never grows a fourth line.
 */
function wrapToLines(text, maxCharsPerLine = 28) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let current = '';
  for (const w of words) {
    const next = current ? `${current} ${w}` : w;
    if (next.length <= maxCharsPerLine) current = next;
    else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function cardHtml(t, wordmark, lines, { kicker, mark } = {}) {
  const family = FONT_URI ? `BrandDisplay, ${t.fontDisplay}` : t.fontDisplay;
  // Card 169's two optional pieces, emitted only when set, so a card without
  // them (og-default.png) is byte-identical to what it always was.
  const extraCss =
    (mark ? `.mark{width:84px;height:84px;object-fit:contain}` : '') +
    (kicker
      ? `.kicker{font-size:26px;line-height:1.2;letter-spacing:.14em;text-transform:uppercase;color:${t.primary}}`
      : '');
  const extraTop =
    (mark ? `<img class="mark" src="${esc(mark)}" alt="">` : '') +
    (kicker ? `<div class="kicker">${esc(kicker)}</div>` : '');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  ${FONT_URI ? `@font-face{font-family:BrandDisplay;src:url(${FONT_URI}) format('woff2');font-display:block}` : ''}
  *{margin:0;padding:0;box-sizing:border-box}
  body{width:${t.width}px;height:${t.height}px;overflow:hidden}
  .card{position:relative;width:${t.width}px;height:${t.height}px;background:${t.bg};
    font-family:${family};text-align:center}
  /* A hairline frame, inset, so the card reads as a printed plate rather than
     as a screenshot of a page. */
  .frame{position:absolute;inset:40px;border:2px solid ${t.taupe};opacity:.5}
  .stack{position:absolute;inset:0;display:flex;flex-direction:column;
    align-items:center;justify-content:center;gap:34px;padding:0 96px}
  .wordmark{font-size:96px;line-height:1.05;color:${t.primaryDark}}
  .rule{width:120px;height:2px;background:${t.primary}}
  .tagline{font-size:32px;line-height:1.35;color:${t.accent}}
  ${extraCss}</style></head><body>
  <div class="card">
    <div class="frame"></div>
    <div class="stack">${extraTop}
      <div class="wordmark">${esc(wordmark)}</div>
      <div class="rule"></div>
      <div class="tagline">${lines.map((l) => `<div>${esc(l)}</div>`).join('')}</div>
    </div>
  </div></body></html>`;
}

// ONE BROWSER FOR THE WHOLE RUN. Launching chromium per card turns a four
// second job into a minute and a half on a site with a card per page.
let browser = null;
async function getBrowser() {
  if (browser) return browser;
  const { chromium } = await import('playwright');
  // Playwright's own Chromium, then the machine's Chrome or Edge (card 169).
  let last;
  for (const opts of [{}, { channel: 'chrome' }, { channel: 'msedge' }]) {
    try {
      browser = await chromium.launch(opts);
      return browser;
    } catch (err) {
      last = err;
    }
  }
  const why = String(last?.message ?? last).split('\n')[0];
  throw new Error(`No browser to draw share cards with: ${why}`);
}

/**
 * Close the shared browser. CALL THIS ONCE AT THE END OF A GENERATOR.
 *
 * It is not optional and the failure mode is nasty: a browser Playwright has
 * not been told to close keeps the event loop alive forever, so the script does
 * all its work, writes every file, prints its last line and then HANGS. That
 * looks exactly like a slow render and cost two ten-minute timeouts before
 * anyone suspected the exit rather than the work.
 */
export async function closeRenderer() {
  if (browser) {
    await browser.close();
    browser = null;
  }
}

/**
 * The card's HTML, for a caller that caches or renders it itself (card 169:
 * build-og-cards.mjs hashes it, so a card is redrawn only when it changes).
 *
 * @param {object} opts
 * @param {string} opts.wordmark - top-line brand text
 * @param {string|string[]} opts.tagline - subtitle; a string is wrapped to ~28 chars/line
 * @param {string} [opts.kicker] - optional small line at the top (a section, a date)
 * @param {string} [opts.mark] - optional data: URI of the site's square icon, drawn above
 * @param {Partial<typeof DEFAULTS>} [opts.theme] - colour/size overrides
 */
export function ogCardHtml({ wordmark, tagline, kicker, mark, theme = {} }) {
  const t = { ...DEFAULTS, ...theme };
  const lines = (Array.isArray(tagline) ? tagline : wrapToLines(tagline, 28)).slice(0, 3);
  return cardHtml(t, wordmark, lines, { kicker, mark });
}

/**
 * Draw a card's HTML to an image buffer (PNG, or JPEG with `quality`).
 * @param {string} html
 * @param {{ type?: 'png' | 'jpeg', quality?: number, theme?: Partial<typeof DEFAULTS> }} [opts]
 * @returns {Promise<Buffer>}
 */
export async function renderOgHtml(html, { type = 'png', quality = 86, theme = {} } = {}) {
  const t = { ...DEFAULTS, ...theme };
  const b = await getBrowser();
  const page = await b.newPage({
    viewport: { width: t.width, height: t.height },
    deviceScaleFactor: 1,
  });
  try {
    await page.setContent(html, { waitUntil: 'load' });
    // Without this the card can be photographed before the face decodes.
    await page.evaluate(() => document.fonts.ready);
    return await page.screenshot({ type, ...(type === 'jpeg' ? { quality } : {}) });
  } finally {
    await page.close();
  }
}

/**
 * Render an OG image PNG.
 *
 * @param {object} opts
 * @param {string} opts.wordmark - top-line brand text
 * @param {string|string[]} opts.tagline - subtitle; a string is wrapped to ~28 chars/line
 * @param {string} opts.outPath - absolute path to write the PNG to
 * @param {Partial<typeof DEFAULTS>} [opts.theme] - colour/size overrides
 */
export async function renderOg({ wordmark, tagline, outPath, theme = {} }) {
  const t = { ...DEFAULTS, ...theme };
  const lines = (Array.isArray(tagline) ? tagline : wrapToLines(tagline, 28)).slice(0, 3);

  if (!existsSync(dirname(outPath))) mkdirSync(dirname(outPath), { recursive: true });

  const b = await getBrowser();
  const page = await b.newPage({
    viewport: { width: t.width, height: t.height },
    deviceScaleFactor: 1,
  });
  await page.setContent(cardHtml(t, wordmark, lines), { waitUntil: 'load' });
  // Without this the card can be photographed before the face decodes, which
  // produces a card set in the fallback: the exact failure this file replaced.
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: outPath, type: 'png' });
  await page.close();

  return { width: t.width, height: t.height, outPath };
}
