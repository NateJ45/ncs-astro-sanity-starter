// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Studio pictures, the pure half (PORTS.md card 137; the video half went with card 242)
// =============================================================================
// Used by tools/guide-shots/capture.mjs (the Site Guide's screenshots, card 130).
// Nothing here opens a browser or a file: it checks a site's capture config and
// converts a control's box into the percent marks a GuideShot takes. Tested in studio-media.test.mjs (npm run test:scripts).
// =============================================================================

/** Steps a shot may use, and the keys each one needs. */
export const STEP_KINDS = {
  goto: ['path'],
  click: ['target'],
  hover: ['target'],
  type: ['target', 'text'],
  press: ['key'],
  wait: ['ms'],
  waitFor: ['target'],
  scroll: ['target'],
};

/** Names covered by default: the kit harness's pretend editor. */
export const DEFAULT_COVER_NAMES = ['Ann Harness'];

/**
 * The account avatar and name, wherever Sanity 6 draws them (the top bar, the
 * presence row, "edited by" lines, the review changes panel). A site adds its own
 * in `cover.selectors`.
 */
export const DEFAULT_COVER_SELECTORS = [
  '[data-testid="user-menu-button"]',
  '[data-ui="Avatar"]',
  '[data-ui="AvatarStack"]',
  '[data-testid="presence-menu-button"]',
];

/** Problems with one step, in plain words. */
export function stepProblems(step, where) {
  if (!step || typeof step !== 'object') return [`${where}: not a step.`];
  const kind = step.do;
  if (!kind || !(kind in STEP_KINDS))
    return [`${where}: "do" must be one of ${Object.keys(STEP_KINDS).join(', ')}.`];
  const out = [];
  for (const k of STEP_KINDS[kind]) {
    if (step[k] === undefined || step[k] === '') out.push(`${where}: "${kind}" needs "${k}".`);
  }
  return out;
}

/**
 * The capture config: { base?, viewport?, cover?, shots: [{ key, path, steps?,
 * clip?, waitFor?, measure? }] }. `clip` is a selector or { x, y, width, height }.
 */
export function shotConfigProblems(config) {
  const out = [];
  if (!config || !Array.isArray(config.shots)) return ['"shots" must be a list.'];
  const keys = new Set();
  config.shots.forEach((s, i) => {
    const where = `shot ${i + 1}${s?.key ? ` (${s.key})` : ''}`;
    if (!/^[a-z0-9-]+$/.test(s?.key ?? ''))
      out.push(`${where}: "key" must be lower-case words joined by hyphens.`);
    if (keys.has(s.key)) out.push(`${where}: the key is used twice.`);
    keys.add(s.key);
    if (typeof s.path !== 'string') out.push(`${where}: "path" is needed ('/' is Home).`);
    (s.steps ?? []).forEach((st, j) => out.push(...stepProblems(st, `${where} step ${j + 1}`)));
    if (s.clip && typeof s.clip !== 'string') {
      for (const k of ['x', 'y', 'width', 'height']) {
        if (typeof s.clip[k] !== 'number') out.push(`${where}: clip needs a number "${k}".`);
      }
    }
  });
  return out;
}

/**
 * A control's box (page pixels) as GuideShot marks in percent of the cropped
 * picture: a ring grown by 3 px and a stone just outside its top right corner.
 */
export function marksFor(box, crop, label) {
  const pct = (v, size) => Math.round((v / size) * 1000) / 10;
  const x = box.x - crop.x - 3;
  const y = box.y - crop.y - 3;
  const w = box.width + 6;
  const h = box.height + 6;
  return {
    ring: {
      kind: 'ring',
      x: pct(x, crop.width),
      y: pct(y, crop.height),
      w: pct(w, crop.width),
      h: pct(h, crop.height),
    },
    stone: {
      kind: 'stone',
      x: Math.min(98, pct(x + w + 6, crop.width)),
      y: Math.max(2, pct(y - 4, crop.height)),
      ...(label ? { label } : {}),
    },
  };
}
