// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Tests for studio-field-text.ts. Run: npm run test:unit
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { contrastRatio } from './contrast.ts';
import { BODY_SIZES, fieldTextCss } from './studio-field-text.ts';
import { interfaceColors, type InterfaceColors, type Scheme } from './studio-interface-palette.ts';

const INKS = { ink: '#111111', muted: '#555555' };
const DARK = { ink: '#EEEEEE', muted: '#BBBBBB' };

/** The second UI package's stylesheet, wherever npm put it. */
function installedSheet(): string | null {
  let dir = dirname(createRequire(import.meta.url).resolve('@sanity/ui'));
  while (!existsSync(join(dir, '@sanity', 'ui', 'dist')) && dirname(dir) !== dir)
    dir = dirname(dir);
  const sheets = [
    join(dir, '@sanity', 'sdk-react', 'node_modules', '@sanity', 'ui', 'dist', 'styles.css'),
    join(dir, '@sanity', 'ui', 'dist', 'styles.css'),
  ];
  const found = sheets.find((f) => existsSync(f));
  return found ? readFileSync(found, 'utf8') : null;
}

test('every name it sets is still in the installed stylesheet', () => {
  const sheet = installedSheet();
  assert.ok(sheet, 'the stylesheet has moved: find it again and check fieldTextCss against it');
  const css = fieldTextCss(INKS, DARK, 1.2);
  const names = [...new Set(css.match(/--sui-[a-z0-9-]+(?=:)/g))];
  assert.ok(names.length > 20);
  for (const n of names) assert.ok(sheet.includes(`${n}:`), `${n} is gone`);
  for (const c of [
    '.sui-tone-default',
    '.sui-tone-neutral',
    '.sui-text-body1',
    '.sui-text-heading1',
  ])
    assert.ok(sheet.includes(c), `${c} is gone`);
  assert.ok(sheet.startsWith('@layer sui'), 'no longer in a layer: our rules may lose');
  assert.ok(sheet.includes(`--sui-body-1:400 ${BODY_SIZES[1]}px/1.5 `), 'the sizes have changed');
});

test('larger text grows body text and its trim, as the theme does', () => {
  const css = fieldTextCss(INKS, DARK, 1.2);
  assert.match(css, /--sui-body-1:400 16px\/1\.5 var\(--si-body\)/);
  assert.match(css, /--sui-body-2:400 18px\//);
  assert.match(css, /--sui-heading-1:400 16px\/1\.25 var\(--si-display\)/);
  assert.match(css, /--sui-trim:-\.386em/);
  assert.doesNotMatch(css, /NaN|undefined/);
});

test('at the usual size, sizes and spacing do not move', () => {
  const css = fieldTextCss(INKS, DARK);
  assert.match(css, /--sui-body-1:400 13px\/1\.5 /);
  assert.doesNotMatch(css, /--sui-trim/);
});

// Palettes in use when this was written, by look. A site's own is guarded the same way.
type Own = Partial<InterfaceColors>;
const PALETTES: Record<string, { light: Own; dark: Own }> = {
  'cream and navy': {
    light: {
      ground: '#F4EEE3',
      card: '#FBF8F1',
      ink: '#26312E',
      muted: '#5A5148',
      soft: '#EAE3D4',
    },
    dark: { ground: '#1A1512', card: '#26201B', ink: '#F4EEE3', muted: '#C8C0B0', soft: '#332C25' },
  },
  'stone and indigo': {
    light: { ground: '#F4EFE6', card: '#FBF9F6', ink: '#14121B', soft: '#EBE4D8' },
    dark: { ground: '#14121B', card: '#1C1926', ink: '#F1ECE3', muted: '#C2BCC9' },
  },
  'sand and rust': {
    light: {
      ground: '#F4EBD6',
      card: '#FBF6EA',
      ink: '#1A1712',
      muted: '#5C513B',
      soft: '#EFE4CB',
    },
    dark: { ground: '#1A1712', card: '#241F17', ink: '#FFEBBB', muted: '#C9B98F', soft: '#2F281D' },
  },
  'linen and forest': {
    light: {
      ground: '#F1E9DD',
      card: '#FBF8F3',
      ink: '#2A2420',
      muted: '#5D534B',
      soft: '#EBE3D6',
    },
    dark: { ground: '#12100E', card: '#1C1916', ink: '#EEE7DD', muted: '#A99F94', soft: '#28231F' },
  },
  'white and brown': {
    light: { card: '#FFFDFA', ink: '#231E1B', muted: '#5A4E46', soft: '#F1E7DC' },
    dark: { card: '#2E2723', ink: '#F5EDE3', muted: '#CDB09A', soft: '#3A312C' },
  },
  'only a dark card': { light: {}, dark: { card: '#2A2420' } },
};

for (const [name, own] of Object.entries(PALETTES)) {
  test(`${name}: labels and help text read at 4.5 to 1 or better`, () => {
    for (const scheme of ['light', 'dark'] as Scheme[]) {
      const c = interfaceColors({ light: {}, dark: {} }, scheme, 'dark', own[scheme]);
      // The package's own panel greys too: a label can sit on those.
      const grounds = [
        c.ground,
        c.card,
        c.soft,
        ...(scheme === 'dark' ? ['#1b1d27'] : ['#eeeef1']),
      ];
      for (const bg of grounds)
        for (const fg of [c.ink, c.muted]) {
          const got = contrastRatio(fg, bg);
          assert.ok(got >= 4.49, `${scheme}: ${fg} on ${bg} is ${got.toFixed(2)}`);
        }
    }
  });
}
