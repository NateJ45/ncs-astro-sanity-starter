// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { routes } from './routes';
import { settle } from './helpers';
import { site } from '../src/data/site';

// =============================================================================
// Contrast, for the elements axe DECLINES TO JUDGE
// =============================================================================
// This suite exists because of a hole in the one we already had, and the hole
// is big enough to drive a site-wide bug through.
//
// axe reports three outcomes per rule, not two: violations, passes, and
// INCOMPLETE. a11y.spec.ts and a11y-dark.spec.ts both assert
// `results.violations` is empty, which is the right assertion and also means an
// incomplete slides through in silence. axe returns incomplete for
// colour-contrast whenever it cannot work the background out for itself, and
// the commonest reason by far is "this element uses complex text shadows".
//
// Measured on stonesteps-50k on 2026-09-08, across five routes in two themes:
// 466 incomplete contrast nodes, 205 unique elements. Every display heading on
// the site, because the design system puts a text-shadow on all of them. The
// contrast gate had never evaluated a single one of them, which is exactly how
// a rule colouring every heading cream-on-cream in light mode shipped through a
// green axe run, along with a featured card whose heading measured 1.15:1.
//
// WHAT THIS DOES. It runs axe for colour-contrast, takes the INCOMPLETE list
// (not the violations, which the other suites already own), and computes the
// ratio itself for each one: the element's colour against the first ancestor
// with a real background, at the element's own font size and weight. So it
// COMPLETES axe rather than reimplementing it, and the two suites cannot
// disagree about the same element.
//
// WHAT IT DELIBERATELY DOES NOT FAIL ON. Elements sitting on a background
// IMAGE or a gradient, where a single colour is not the honest answer and a
// number would be a guess. Those are counted and printed, so a growing pile is
// visible, but they do not go red: a gate that fails on something nobody can
// fix gets muted, and a muted gate is worse than no gate.
// =============================================================================

// WCAG AA thresholds (3:1 large, 4.5:1 otherwise) are applied inside the
// browser evaluation below, where the font size and weight are readable.

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Checked {
  selector: string;
  text: string;
  fg: string;
  bg: string;
  ratio: number;
  required: number;
  undetermined: boolean;
  /** Present only for elements measured against a photograph or gradient. */
  box?: Box;
  /**
   * Where the element's own top-left corner sat (page coordinates) when `box`
   * was taken. The photo pass compares it with where the element is when the
   * picture is taken, and moves `box` by the difference, so a late layout shift
   * cannot point the camera at the wrong part of the page.
   */
  anchor?: { x: number; y: number };
}

/**
 * Resolve each incomplete node in the page and measure it.
 *
 * Runs in the browser because it needs computed styles and the live ancestor
 * chain. Returns one row per node, with `undetermined` set where the answer
 * would be a guess.
 */
async function measure(page: Parameters<typeof settle>[0], selectors: string[]) {
  return page.evaluate((sels: string[]) => {
    // RESOLVE COLOURS THROUGH A CANVAS, NOT A REGEX.
    //
    // getComputedStyle does not promise rgb(). Tailwind 4 emits oklch/oklab, and
    // Chromium hands those straight back, so `oklab(0.944 0.002 0.065 / 0.8)`
    // parsed as if it were rgb() gives a luminance of roughly nothing and a
    // confident 1.17:1 for text that is actually fine. The first run of this
    // suite did exactly that and reported two false failures, which is the
    // failure mode that gets a gate switched off.
    //
    // Painting one pixel and reading it back asks the browser to do the colour
    // maths, so every CSS colour syntax resolves, today's and next year's, and
    // the alpha channel comes back with it.
    const cvs = document.createElement('canvas');
    cvs.width = 1;
    cvs.height = 1;
    const ctx = cvs.getContext('2d', { willReadFrequently: true });

    const toRgba = (colour: string): [number, number, number, number] | null => {
      if (!ctx) return null;
      ctx.clearRect(0, 0, 1, 1);
      // An unparseable value leaves fillStyle untouched, so seed a known colour
      // and treat "unchanged" as unparseable rather than as black.
      ctx.fillStyle = '#010203';
      ctx.fillStyle = colour;
      if (ctx.fillStyle === '#010203' && colour.replace(/\s/g, '') !== '#010203') return null;
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2], d[3] / 255];
    };

    const luminance = (rgb: [number, number, number]): number => {
      const [r, g, b] = rgb.map((v) => {
        const n = v / 255;
        return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };

    /** Lay a partly transparent colour over its background, as the screen does. */
    const composite = (
      fg: [number, number, number, number],
      bg: [number, number, number, number],
    ): [number, number, number] => [
      fg[0] * fg[3] + bg[0] * (1 - fg[3]),
      fg[1] * fg[3] + bg[1] * (1 - fg[3]),
      fg[2] * fg[3] + bg[2] * (1 - fg[3]),
    ];

    const opaqueEnough = (c: string) => {
      const v = toRgba(c);
      return !!v && v[3] > 0.99;
    };

    // Every painted media box on the page, in viewport coordinates.
    //
    // WALKING ANCESTORS FOR A CSS background-image IS NOT ENOUGH. A hero
    // photograph is almost always an <img> ELEMENT with the type positioned
    // over it, not a background on an ancestor, so an ancestor walk sails
    // straight past it and measures the section's background colour instead.
    // A deliberately poor label placed over the hero proved exactly that: the
    // gate reported it against the page cream and never looked at the photo.
    // Anything whose box overlaps a media box is measured from pixels.
    // RASTER MEDIA ONLY, deliberately. Including <svg> swept in the decorative
    // topo overlay, which spans whole sections, so every element in them became
    // "over media" and the run hit its measurement cap. The topo is a low-opacity
    // vector over a solid background, and the colour path judges that correctly.
    //
    // `[data-contrast-media]` IS THE OPT-IN FOR EVERYTHING ELSE. A vector layer
    // dense enough to change what is behind the type (a spatter field, a heavy
    // pattern) marks itself with that attribute and gets measured from pixels
    // like a photograph. This is deliberately opt-in rather than automatic:
    // "measure every SVG" is the rule that broke, and a decorative hairline
    // asking to be measured is a false alarm the whole suite pays for. The
    // attribute means "I am dense enough to matter", and the author of the
    // layer is the one who knows that.
    const mediaBoxes = [
      ...document.querySelectorAll('img,video,canvas,picture,[data-contrast-media]'),
    ]
      .map((m) => (m as HTMLElement).getBoundingClientRect())
      .filter((r) => r.width > 8 && r.height > 8);
    const overlapsMedia = (r: DOMRect) =>
      mediaBoxes.some(
        (m) => !(r.right <= m.left || r.left >= m.right || r.bottom <= m.top || r.top >= m.bottom),
      );

    /** The first ancestor that actually paints, or null when an image gets in the way. */
    const backdrop = (el: Element): { colour: string | null; image: boolean } => {
      // AN ELEMENT THAT PAINTS ITS OWN OPAQUE BACKGROUND IS ITS OWN BACKDROP,
      // whatever it happens to sit over. Pixel sampling works by hiding the
      // element and photographing what is behind it, which for a solid button
      // photographs the page UNDER the button rather than the button. The
      // header's Register plate is cream on rust sitting over the hero's mud:
      // measured that way it came back as cream on cream at 1.09:1, which is
      // both alarming and false. Checked before the media test, because the
      // media test is the one that would otherwise win.
      const own = getComputedStyle(el).backgroundColor;
      if (opaqueEnough(own)) return { colour: own, image: false };

      if (overlapsMedia((el as HTMLElement).getBoundingClientRect()))
        return { colour: null, image: true };
      let node: Element | null = el;
      while (node && node !== document.documentElement) {
        const cs = getComputedStyle(node);
        if (cs.backgroundImage && cs.backgroundImage !== 'none')
          return { colour: null, image: true };
        if (opaqueEnough(cs.backgroundColor)) return { colour: cs.backgroundColor, image: false };
        node = node.parentElement;
      }
      const body = getComputedStyle(document.body).backgroundColor;
      return { colour: opaqueEnough(body) ? body : 'rgb(255, 255, 255)', image: false };
    };

    const out: unknown[] = [];
    for (const sel of sels) {
      let el: Element | null = null;
      try {
        el = document.querySelector(sel);
      } catch {
        continue; // a selector axe can build but querySelector cannot parse
      }
      if (!el || !(el as HTMLElement).getClientRects().length) continue;

      const cs = getComputedStyle(el);
      const text = (el.textContent ?? '').trim();
      if (!text) continue;

      // PURE DECORATION IS EXEMPT, AND THIS IS THE ONLY WAY TO CLAIM IT.
      // WCAG 1.4.3 excludes "Incidental" text: text that is pure decoration
      // carries no contrast requirement. An oversized watermark of a value the
      // page already states in full is exactly that, and axe agrees, because it
      // does not evaluate aria-hidden text either.
      //
      // The claim needs BOTH halves. `data-contrast-decorative` says the author
      // meant it, and aria-hidden proves the text is genuinely out of the
      // accessibility tree rather than merely inconvenient to fix: the
      // attribute on its own is a loophole, and a gate with a loophole is a
      // gate that stops being trusted. Anything failing the second half is
      // still measured, and still fails.
      if (el.closest('[data-contrast-decorative]') && el.closest('[aria-hidden="true"]')) {
        continue;
      }

      // OUTLINED TEXT HAS NO FILL COLOUR TO MEASURE. The logo's lowercase k
      // is drawn with `color: transparent` and a -webkit-text-stroke, so what
      // you see is the stroke. Measuring the fill returns 1:1 and reports a
      // perfectly legible letter as invisible, which is a false alarm and the
      // fastest way to get a gate ignored.
      const strokeW = parseFloat(cs.webkitTextStrokeWidth || '0');
      const fillAlpha = toRgba(cs.color)?.[3] ?? 1;
      if (strokeW > 0 && fillAlpha < 0.05) continue;

      const back = backdrop(el);
      const px = parseFloat(cs.fontSize);
      const bold = parseInt(cs.fontWeight, 10) >= 700;
      const required = px >= 24 || (px >= 18.66 && bold) ? 3 : 4.5;

      if (back.image || back.colour === null) {
        // Measured in a second pass, from the rendered pixels. Recorded here
        // with the box so the caller can screenshot behind it. See
        // measureOverImages().
        //
        // ONLY THE PAINTED PART IS MEASURED. Text clipped with `clip-path: inset()`
        // (the funnel cover's two-copy headline: ink on the paper side, a paper
        // twin on the photo side, each clipped to its own side) is not drawn
        // outside its inset, so the box is cut down to it. Each inset is resolved
        // by the browser itself, through an absolutely placed probe with the same
        // four offsets, so calc(), min() and em need no parsing here.
        const insetOf = (n: HTMLElement, args: string): DOMRect | null => {
          const parts: string[] = [];
          let depth = 0;
          let cur = '';
          for (const ch of args.split(/\sround\s/)[0]!) {
            if (ch === '(') depth++;
            if (ch === ')') depth--;
            if (ch === ' ' && depth === 0) {
              if (cur) parts.push(cur);
              cur = '';
            } else cur += ch;
          }
          if (cur) parts.push(cur);
          if (!parts.length) return null;
          const [t, r2 = t, b = t, l = r2] = parts as [string, string?, string?, string?];
          const probe = document.createElement('div');
          probe.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;top:${t};right:${r2};bottom:${b};left:${l}`;
          const was = n.style.position;
          if (getComputedStyle(n).position === 'static') n.style.position = 'relative';
          n.appendChild(probe);
          const box = probe.getBoundingClientRect();
          probe.remove();
          n.style.position = was;
          return box;
        };
        let r: {
          left: number;
          top: number;
          right: number;
          bottom: number;
          width: number;
          height: number;
        } = (el as HTMLElement).getBoundingClientRect();
        for (
          let n: HTMLElement | null = el as HTMLElement;
          n && n !== document.body;
          n = n.parentElement
        ) {
          const m = /^inset\((.*)\)$/.exec(getComputedStyle(n).clipPath);
          const c = m ? insetOf(n, m[1]!) : null;
          if (!c) continue;
          const left = Math.max(r.left, c.left);
          const top = Math.max(r.top, c.top);
          const right = Math.min(r.right, c.right);
          const bottom = Math.min(r.bottom, c.bottom);
          r = {
            left,
            top,
            right,
            bottom,
            width: Math.max(0, right - left),
            height: Math.max(0, bottom - top),
          };
        }
        // Clipped away entirely: nothing is painted, so there is nothing to read.
        if (r.width < 1 || r.height < 1) continue;
        out.push({
          selector: sel,
          text: text.slice(0, 40),
          fg: cs.color,
          bg: 'image or gradient',
          ratio: 0,
          required,
          undetermined: true,
          anchor: {
            x: (el as HTMLElement).getBoundingClientRect().left + window.scrollX,
            y: (el as HTMLElement).getBoundingClientRect().top + window.scrollY,
          },
          box: {
            x: Math.max(0, Math.floor(r.left + window.scrollX)),
            y: Math.max(0, Math.floor(r.top + window.scrollY)),
            width: Math.max(1, Math.ceil(r.width)),
            height: Math.max(1, Math.ceil(r.height)),
          },
        });
        continue;
      }

      const fg = toRgba(cs.color);
      const bgRgba = toRgba(back.colour);
      if (!fg || !bgRgba) continue;
      // Text carrying its own alpha (text-foreground/80 and friends) is only
      // as readable as what shows through it, so blend before measuring. This
      // is the trap that has bitten this project four times with opacity
      // utilities, and the reason the number has to come from the composite.
      const a = luminance(composite(fg, bgRgba));
      const b = luminance([bgRgba[0], bgRgba[1], bgRgba[2]]);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

      out.push({
        selector: sel,
        text: text.slice(0, 40),
        fg: cs.color,
        bg: back.colour,
        ratio: Math.round(ratio * 100) / 100,
        required,
        undetermined: false,
      });
    }
    return out;
  }, selectors);
}

/**
 * Measure text that sits over a photograph or a gradient, from the pixels.
 *
 * THIS IS THE PART THAT MAKES AMBITIOUS BACKGROUNDS SAFE. The first version of
 * this suite skipped these elements, on the reasoning that a single colour is
 * not an honest answer behind an image. That is true, and it left a hole
 * exactly where the risk is highest: type over a photograph is the classic way
 * to ship unreadable text, and it is what the texture work introduces.
 *
 * The method, per element:
 *   1. Hide the element, so the camera sees only what is BEHIND it.
 *   2. Screenshot its box.
 *   3. Send the PNG back into the page and read it through a canvas, so the
 *      browser does the decoding and no image library is needed.
 *   4. Build a luminance histogram of the real background pixels.
 *   5. Report the ratio that holds for 95% of them.
 *
 * THE 95% IS DELIBERATE. WCAG has no rule for text on an image, and a strict
 * worst-pixel test fails on a single stray highlight, which would make the gate
 * unusable and therefore ignored. Requiring the ratio to hold across all but the
 * worst 5% of the area is the practical reading, and it still catches the real
 * failure: type laid over a busy or badly-chosen part of a photograph.
 */
async function measureOverImages(
  page: Parameters<typeof settle>[0],
  rows: Checked[],
): Promise<Checked[]> {
  const out: Checked[] = [];
  // Bounded on purpose: this costs a screenshot per element, and a page that
  // puts a hundred labels on a photograph has a design problem the gate should
  // report rather than spend five minutes measuring.
  const MAX = 25;
  let done = 0;

  for (const row of rows) {
    if (!row.box || done >= MAX) {
      out.push(row);
      continue;
    }
    done += 1;

    // Hide this element, AND any other text sitting inside its box.
    //
    // visibility:hidden removes an element and its background from the paint
    // while keeping layout identical, so nothing behind it shifts between the
    // measurement and the real render.
    //
    // WHY THE NEIGHBOURS GO TOO. Hiding only the target leaves any text that
    // overlaps its box in the photograph, and that ink is then sampled AS IF IT
    // WERE THE BACKGROUND. A per-letter headline proved it: with one letter
    // hidden, its neighbours leaned into the gap and the letter was reported at
    // 1.05:1 against what was really the letter next to it. Only leaf elements
    // are hidden, so this never takes out a section and the real background
    // (including a card's own photograph) is left exactly as it paints.
    //
    // IN VIEW, NOT FULL PAGE (2026-12-12). The camera used to photograph the
    // box straight from page coordinates with `fullPage: true`, which makes
    // Chromium capture beyond the viewport. On a loaded CI runner that capture
    // sometimes returned the wrong pixels: Home's gospel heading (white on the
    // navy brick wall) and once the hero headline came back as white text at
    // 1:1, and the trace's frames for that clip showed the top of the page and
    // the word still drawn, not the band behind it. Main went red and green on
    // the same code. So each element is now scrolled to the middle of the
    // viewport and photographed there, the way a visitor sees it, and its box is
    // moved by however far the element itself has shifted since it was measured
    // (`anchor`), so a late layout change cannot aim the camera elsewhere.
    const clip = await page.evaluate(
      async ([sel, box, anchor]: [string, Box, { x: number; y: number } | null]) => {
        const el = document.querySelector(sel) as HTMLElement | null;
        if (!el) return null;
        const frame = () => new Promise((done) => requestAnimationFrame(() => done(null)));
        const before = el.getBoundingClientRect();
        const centre = before.top + window.scrollY + before.height / 2;
        window.scrollTo(0, Math.max(0, centre - window.innerHeight / 2));
        await frame();
        await frame();

        const r = el.getBoundingClientRect();
        const dx = anchor ? r.left + window.scrollX - anchor.x : 0;
        const dy = anchor ? r.top + window.scrollY - anchor.y : 0;
        const also: HTMLElement[] = [];
        for (const other of document.querySelectorAll<HTMLElement>('body *')) {
          if (other === el || other.contains(el) || el.contains(other)) continue;
          if (other.children.length > 0) continue;
          if (!other.textContent || !other.textContent.trim()) continue;
          const o = other.getBoundingClientRect();
          if (o.right <= r.left || o.left >= r.right || o.bottom <= r.top || o.top >= r.bottom) {
            continue;
          }
          also.push(other);
        }
        el.style.visibility = 'hidden';
        for (const a of also) a.style.visibility = 'hidden';
        (window as unknown as { __contrastHidden?: HTMLElement[] }).__contrastHidden = also;
        await frame();

        // The box in VIEWPORT coordinates, cut to what is on screen.
        const left = Math.max(0, Math.floor(box.x + dx - window.scrollX));
        const top = Math.max(0, Math.floor(box.y + dy - window.scrollY));
        const right = Math.min(
          window.innerWidth,
          Math.ceil(box.x + dx - window.scrollX + box.width),
        );
        const bottom = Math.min(
          window.innerHeight,
          Math.ceil(box.y + dy - window.scrollY + box.height),
        );
        if (right - left < 1 || bottom - top < 1) return null;
        return { x: left, y: top, width: right - left, height: bottom - top };
      },
      [row.selector, row.box, row.anchor ?? null] as [string, Box, { x: number; y: number } | null],
    );

    let shot: string | null = null;
    try {
      if (clip) shot = (await page.screenshot({ clip })).toString('base64');
    } catch {
      // A box that is off-screen or zero-area cannot be photographed. Leave the
      // row undetermined rather than inventing a number for it.
    }

    await page.evaluate((sel) => {
      const el = document.querySelector(sel) as HTMLElement | null;
      if (el) el.style.visibility = '';
      const w = window as unknown as { __contrastHidden?: HTMLElement[] };
      for (const a of w.__contrastHidden ?? []) a.style.visibility = '';
      w.__contrastHidden = [];
    }, row.selector);

    if (!shot) {
      out.push(row);
      continue;
    }

    const result = await page.evaluate(
      async ([b64, fgColour]: [string, string]) => {
        const img = new Image();
        img.src = 'data:image/png;base64,' + b64;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        if (!ctx) return null;
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, c.width, c.height).data;

        const lin = (v: number) => {
          const n = v / 255;
          return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
        };
        const lumOf = (r: number, g: number, b: number) =>
          0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);

        // The text colour, resolved the same way the rest of the suite does it.
        const probe = document.createElement('canvas');
        probe.width = probe.height = 1;
        const pctx = probe.getContext('2d', { willReadFrequently: true });
        if (!pctx) return null;
        pctx.fillStyle = '#010203';
        pctx.fillStyle = fgColour;
        pctx.fillRect(0, 0, 1, 1);
        const fp = pctx.getImageData(0, 0, 1, 1).data;
        const fgLum = lumOf(fp[0], fp[1], fp[2]);

        // Histogram the background, then find the ratio that 95% of it meets.
        const BUCKETS = 128;
        const hist = new Array(BUCKETS).fill(0);
        let total = 0;
        for (let i = 0; i < data.length; i += 4) {
          const l = lumOf(data[i], data[i + 1], data[i + 2]);
          hist[Math.min(BUCKETS - 1, Math.floor(l * BUCKETS))] += 1;
          total += 1;
        }
        if (!total) return null;

        const ratios: { ratio: number; count: number }[] = [];
        for (let i = 0; i < BUCKETS; i += 1) {
          if (!hist[i]) continue;
          const l = (i + 0.5) / BUCKETS;
          const ratio = (Math.max(fgLum, l) + 0.05) / (Math.min(fgLum, l) + 0.05);
          ratios.push({ ratio, count: hist[i] });
        }
        ratios.sort((a, b) => a.ratio - b.ratio);

        // Walk from the worst ratio up until 5% of the area is behind us; the
        // ratio there is the one that holds for the remaining 95%.
        let seen = 0;
        for (const r of ratios) {
          seen += r.count;
          if (seen / total >= 0.05) return Math.round(r.ratio * 100) / 100;
        }
        return Math.round(ratios[ratios.length - 1].ratio * 100) / 100;
      },
      [shot, row.fg] as [string, string],
    );

    if (result === null) {
      out.push(row);
      continue;
    }
    out.push({
      ...row,
      bg: 'photograph or gradient, measured',
      ratio: result,
      undetermined: false,
    });
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  return out;
}

async function sweep(page: Parameters<typeof settle>[0], route: string) {
  await page.goto(route, { waitUntil: 'domcontentloaded' });
  await settle(page);

  const results = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  const selectors = [
    ...new Set(
      results.incomplete.flatMap((r) => r.nodes.flatMap((n) => n.target.map((t) => String(t)))),
    ),
  ];
  if (selectors.length === 0) return { failures: [] as Checked[], undetermined: 0, checked: 0 };

  const first = (await measure(page, selectors)) as Checked[];
  // Second pass: anything the colour maths could not judge, because it sits on
  // a photograph or a gradient, is measured from the rendered pixels instead.
  const rows = await measureOverImages(page, first);
  return {
    failures: rows.filter((r) => !r.undetermined && r.ratio < r.required),
    undetermined: rows.filter((r) => r.undetermined).length,
    checked: rows.length,
  };
}

function report(route: string, theme: string, failures: Checked[]): string {
  return [
    `${failures.length} element(s) below AA on ${route} in ${theme} mode,`,
    'each one invisible to axe because it could not determine the background:',
    ...failures.map(
      (f) =>
        `  ${f.ratio}:1 (needs ${f.required}) ${f.fg} on ${f.bg}\n` +
        `    ${f.selector}\n    "${f.text}"`,
    ),
  ].join('\n');
}

for (const theme of ['light', 'dark'] as const) {
  test.describe(`Contrast beyond axe (${theme} mode)`, () => {
    for (const route of routes) {
      test(`${route} has no unevaluated contrast failures in ${theme} mode`, async ({ page }) => {
        if (theme === 'dark') {
          await page.addInitScript((key) => {
            window.localStorage.setItem(key, 'dark');
          }, site.themeStorageKey);
        }
        await page.goto(route, { waitUntil: 'domcontentloaded' });

        // Same guard as a11y-dark.spec.ts: without it a broken storage key
        // means this suite audits light mode twice and reports success.
        if (theme === 'dark') {
          await expect(page.locator('html')).toHaveClass(/dark/);
        }

        const { failures, undetermined, checked } = await sweep(page, route);

        // Printed rather than asserted: a background image is not a bug, and
        // a rising count is worth seeing without going red for it.
        if (undetermined > 0) {
          // Only elements that could not be photographed at all reach here now:
          // off-screen boxes, zero-area boxes, or the overflow past the cap.
          console.log(`  ${route} (${theme}): ${undetermined} of ${checked} could not be measured`);
        }

        expect(failures, failures.length ? report(route, theme, failures) : undefined).toEqual([]);
      });
    }
  });
}
