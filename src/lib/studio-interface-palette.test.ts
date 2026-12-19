// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Tests for studio-interface-palette.ts. Run: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { contrastRatio } from './contrast.ts';
import {
  interfaceColors,
  paletteCss,
  readable,
  TONE_COLORS,
  type MenuTreatment,
  type PaletteInput,
  type Scheme,
} from './studio-interface-palette.ts';

const brand = JSON.parse(
  readFileSync(new URL('../../brand/brand.config.json', import.meta.url), 'utf8'),
);
const BRANDS: Record<string, PaletteInput> = {
  'this site': { light: brand.palette.light, dark: brand.palette.dark, chrome: '#434E5C' },
  'a pale yellow brand': {
    light: { '--background': '#FFFDF5', '--card': '#FFFFFF', '--primary': '#F5D547' },
    dark: { '--background': '#15130A', '--card': '#1F1C10', '--primary': '#F5D547' },
    chrome: '#F5D547',
  },
  'a near-black brand': {
    light: { '--background': '#FFFFFF', '--primary': '#0A0A0A' },
    dark: { '--background': '#050505', '--primary': '#0A0A0A' },
    chrome: '#0A0A0A',
  },
  'an empty palette': { light: {}, dark: {} },
};

for (const [name, input] of Object.entries(BRANDS)) {
  for (const scheme of ['light', 'dark'] as Scheme[]) {
    for (const treatment of ['dark', 'light', 'accent'] as MenuTreatment[]) {
      test(`${name}, ${scheme} scheme, ${treatment} menu: every pair reads`, () => {
        const c = interfaceColors(input, scheme, treatment);
        const pairs: [string, string, string, number][] = [
          ['ink on ground', c.ink, c.ground, 7],
          ['ink on card', c.ink, c.card, 7],
          ['muted on ground', c.muted, c.ground, 4.5],
          ['muted on card', c.muted, c.card, 4.5],
          ['muted on soft', c.muted, c.soft, 4.5],
          ['accent on card', c.accent, c.card, 4.5],
          ['label on accent', c.onAccent, c.accent, 4.5],
          ['label on hovered accent', c.onAccent, c.accentDark, 4.5],
          ['link on ground', c.link, c.ground, 4.5],
          ['menu words', c.railInk, c.rail, 7],
          ['menu marker', c.railMark, c.rail, 4.5],
          ['focus ring', c.ring, c.ground, 3],
        ];
        for (const [what, a, b, min] of pairs) {
          const got = contrastRatio(a, b);
          assert.ok(got >= min - 0.01, `${what}: ${a} on ${b} is ${got.toFixed(2)}, wants ${min}`);
        }
      });
    }
  }
}

test('status tones read in both schemes', () => {
  for (const scheme of ['light', 'dark'] as Scheme[])
    for (const [tone, c] of Object.entries(TONE_COLORS[scheme]))
      assert.ok(contrastRatio(c.fg, c.bg) >= 4.5, `${scheme} ${tone}`);
});

test('a color that already reads is left alone', () => {
  assert.equal(readable('#123456', ['#FFFFFF']), '#123456');
});

test("a site's override wins, and is still guarded", () => {
  // A fixed brand, not this site's: the nudge depends on the page color behind the accent.
  const c = interfaceColors(BRANDS['a near-black brand'], 'light', 'dark', {
    accent: '#0B5FFF',
    rail: '#FFE9A8',
  });
  assert.equal(c.accent, '#0B5FFF');
  assert.equal(c.rail, '#FFE9A8');
  assert.ok(contrastRatio(c.railInk, c.rail) >= 7);
});

test('the stylesheet carries both schemes', () => {
  const css = paletteCss(BRANDS['this site'], 'dark');
  assert.match(css, /:root\{--si-ground:/);
  assert.match(css, /:root\[data-si-scheme="dark"\]\{--si-ground:/);
  assert.match(css, /--si-accent-dark:/);
  assert.doesNotMatch(css, /undefined|NaN/);
});
