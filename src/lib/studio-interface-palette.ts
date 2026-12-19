// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// The Studio interface's colors, worked out from the brand (PORTS.md card 241)
// =============================================================================
// Pure: brand.config.json's light and dark palettes (plus a site's own overrides)
// in, two sets of `--si-*` CSS variables out, one per scheme. Every interface
// stylesheet draws with those variables only, so a site changes its colors in one
// place and the dark scheme is never a second stylesheet.
//
// Guards, so a pale or a very bright brand still gives readable text:
//   - ink and muted text reach AA on the page and on a card;
//   - the accent reaches AA as text on both, and its own label (on-accent) on it;
//   - the menu's words and marker reach AA on the menu's color.
// A color that fails is moved lighter or darker, never swapped for another hue.
// Unit tests: studio-interface-palette.test.ts.
// =============================================================================

import { AA_BODY_TEXT, contrastRatio } from './contrast.ts';
import { hexToHsl, hslToHex, isHex, mix } from './studio-theme.ts';

export type Scheme = 'light' | 'dark';
/** How the side menu is painted. `dark`: the brand's deep color. `light`: paper. `accent`: the accent itself. */
export type MenuTreatment = 'dark' | 'light' | 'accent';

/** Every color the interface draws with. A site may override any of them, per scheme. */
export interface InterfaceColors {
  /** The page behind the cards. */
  ground: string;
  card: string;
  ink: string;
  muted: string;
  rule: string;
  /** Quiet fills: chips, keys, skeletons. */
  soft: string;
  /** A hover or selected row. */
  tint: string;
  accent: string;
  accentDark: string;
  onAccent: string;
  link: string;
  ring: string;
  rail: string;
  railInk: string;
  /** The marker and small labels in the menu. */
  railMark: string;
  railEdge: string;
}

export interface PaletteInput {
  light: Record<string, string | undefined>;
  dark: Record<string, string | undefined>;
  /** The deep color the top bar already uses (STUDIO_COLORS.chrome.bg): guarded for white text. */
  chrome?: string;
}

const hexOr = (v: string | undefined, fallback: string) => (isHex(v) ? v.trim() : fallback);

/** Move `color` lighter or darker, keeping its hue, until it reaches `min` against every background. */
export function readable(color: string, backgrounds: string[], min = AA_BODY_TEXT): string {
  const ok = (c: string) => backgrounds.every((bg) => contrastRatio(c, bg) >= min);
  if (ok(color)) return color;
  const hsl = hexToHsl(color);
  // Try both directions and keep the nearer one that passes.
  for (let step = 0.01; step <= 1; step += 0.01) {
    const darker = hslToHex({ ...hsl, l: Math.max(0, hsl.l - step) });
    if (ok(darker)) return darker;
    const lighter = hslToHex({ ...hsl, l: Math.min(1, hsl.l + step) });
    if (ok(lighter)) return lighter;
  }
  return contrastRatio('#FFFFFF', backgrounds[0]) >= contrastRatio('#000000', backgrounds[0])
    ? '#FFFFFF'
    : '#000000';
}

/** White or the page's ink, whichever reads better on `bg`. */
function labelOn(bg: string, ink: string): string {
  const white = contrastRatio('#FFFFFF', bg);
  return white >= AA_BODY_TEXT || white >= contrastRatio(ink, bg) ? '#FFFFFF' : ink;
}

function railColors(
  treatment: MenuTreatment,
  scheme: Scheme,
  base: Pick<InterfaceColors, 'ground' | 'card' | 'ink' | 'accent' | 'rule'>,
  chrome: string,
): Pick<InterfaceColors, 'rail' | 'railInk' | 'railMark' | 'railEdge'> {
  if (treatment === 'light') {
    const rail = base.card;
    return {
      rail,
      railInk: base.ink,
      railMark: readable(base.accent, [rail]),
      railEdge: base.rule,
    };
  }
  // A filled menu: deep enough for white words at 70% strength, in both schemes.
  const source = treatment === 'accent' ? base.accent : chrome;
  let rail = readable(source, ['#FFFFFF'], treatment === 'accent' ? 7.5 : 9);
  if (scheme === 'dark') rail = mix(rail, '#000000', treatment === 'accent' ? 0.18 : 0.3);
  const railInk = mix('#FFFFFF', rail, 0.05);
  return {
    rail,
    railInk,
    railMark: readable(mix(base.accent, '#FFFFFF', 0.55), [rail], 5),
    railEdge: mix(rail, scheme === 'dark' ? '#FFFFFF' : '#000000', 0.12),
  };
}

/** The colors of one scheme, guarded. `overrides` are the site's own (used as given, then guarded). */
export function interfaceColors(
  input: PaletteInput,
  scheme: Scheme,
  treatment: MenuTreatment = 'dark',
  overrides: Partial<InterfaceColors> = {},
): InterfaceColors {
  const p = scheme === 'dark' ? input.dark : input.light;
  const d =
    scheme === 'dark'
      ? { ground: '#17191C', card: '#202327', ink: '#F2F3F2' }
      : { ground: '#FBFBFA', card: '#FFFFFF', ink: '#24262A' };
  const ground = overrides.ground ?? hexOr(p['--background'], d.ground);
  const card = overrides.card ?? hexOr(p['--card'], d.card);
  const both = [ground, card];
  const ink = readable(overrides.ink ?? hexOr(p['--foreground'], d.ink), both, 7);
  const rule = overrides.rule ?? hexOr(p['--border'], mix(card, ink, 0.16));
  // A brand's `--muted` is often the card itself in the dark scheme, which would hide every chip.
  const brandSoft = hexOr(p['--muted'], mix(card, ink, 0.07));
  const soft =
    overrides.soft ?? (contrastRatio(brandSoft, card) < 1.04 ? mix(card, ink, 0.09) : brandSoft);
  const tint = overrides.tint ?? hexOr(p['--accent'], mix(card, ink, 0.1));
  const muted = readable(
    overrides.muted ?? hexOr(p['--muted-foreground'], mix(ink, ground, 0.35)),
    [...both, soft],
  );
  const accent = readable(overrides.accent ?? hexOr(p['--primary'], ink), both);
  const accentDark =
    overrides.accentDark ?? mix(accent, scheme === 'dark' ? '#FFFFFF' : '#000000', 0.18);
  const onAccent = readable(
    overrides.onAccent ?? labelOn(accent, scheme === 'dark' ? ground : ink),
    [accent, accentDark],
  );
  const base = { ground, card, ink, accent, rule };
  const rail = railColors(treatment, scheme, base, hexOr(input.chrome, '#2A2D31'));
  if (overrides.rail) {
    rail.rail = overrides.rail;
    rail.railInk = labelOn(rail.rail, ink);
    rail.railMark = readable(rail.railMark, [rail.rail]);
    rail.railEdge = mix(rail.rail, rail.railInk, 0.12);
  }
  return {
    ground,
    card,
    ink,
    muted,
    rule,
    soft,
    tint,
    accent,
    accentDark,
    onAccent,
    link: readable(overrides.link ?? hexOr(p['--link'], accent), both),
    ring: readable(overrides.ring ?? hexOr(p['--ring'], accent), both, 3),
    rail: rail.rail,
    railInk: readable(overrides.railInk ?? rail.railInk, [rail.rail], 7),
    railMark: readable(overrides.railMark ?? rail.railMark, [rail.rail]),
    railEdge: overrides.railEdge ?? rail.railEdge,
  };
}

/**
 * The status tones, the same on every site: green is always "all well". `alert` takes the
 * brand's accent on the light scheme only when it is red enough to mean it, so it is fixed here.
 */
export const TONE_COLORS: Record<Scheme, Record<string, { fg: string; bg: string; bd: string }>> = {
  light: {
    ok: { fg: '#1D5B34', bg: '#E3F1E7', bd: '#BCDCC6' },
    warn: { fg: '#704404', bg: '#FBEFD6', bd: '#EFD39A' },
    alert: { fg: '#FFFFFF', bg: '#A12B1F', bd: '#A12B1F' },
    info: { fg: '#1F4F86', bg: '#E4EEFA', bd: '#BCD2EE' },
    quiet: { fg: '#55504B', bg: '#EFEDEA', bd: '#D9D5D0' },
    draft: { fg: '#8A2F1D', bg: '#FFFFFF', bd: '#E2B4A8' },
  },
  dark: {
    ok: { fg: '#A6E0B8', bg: '#173324', bd: '#2C5A40' },
    warn: { fg: '#F3D08B', bg: '#3A2B0E', bd: '#6A5120' },
    alert: { fg: '#FFFFFF', bg: '#B03A2D', bd: '#C9574A' },
    info: { fg: '#A9CBF5', bg: '#172C45', bd: '#2E4F76' },
    quiet: { fg: '#CFCBC6', bg: '#2E2D2C', bd: '#4A4845' },
    draft: { fg: '#F3B3A4', bg: '#2A1B18', bd: '#6E3F35' },
  },
};

export type ToneOverrides = Partial<
  Record<Scheme, Record<string, Partial<{ fg: string; bg: string; bd: string }>>>
>;

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** One scheme's declarations: `--si-ground:#fff;...` */
export function paletteDeclarations(
  colors: InterfaceColors,
  scheme: Scheme,
  own: ToneOverrides = {},
): string {
  const tones = Object.entries(TONE_COLORS[scheme]).flatMap(([tone, base]) => {
    const c = { ...base, ...own[scheme]?.[tone] };
    return [
      `--si-${tone}-fg:${readable(c.fg, [c.bg])}`,
      `--si-${tone}-bg:${c.bg}`,
      `--si-${tone}-bd:${c.bd}`,
    ];
  });
  return [...Object.entries(colors).map(([k, v]) => `--si-${kebab(k)}:${v}`), ...tones].join(';');
}

/** Both schemes as one stylesheet. `data-si-scheme` on <html> picks (Shell.tsx sets it). */
export function paletteCss(
  input: PaletteInput,
  treatment: MenuTreatment,
  overrides: {
    light?: Partial<InterfaceColors>;
    dark?: Partial<InterfaceColors>;
    tones?: ToneOverrides;
  } = {},
): string {
  const light = interfaceColors(input, 'light', treatment, overrides.light);
  const dark = interfaceColors(input, 'dark', treatment, overrides.dark);
  return (
    `:root{${paletteDeclarations(light, 'light', overrides.tones)}}\n` +
    `:root[data-si-scheme="dark"]{${paletteDeclarations(dark, 'dark', overrides.tones)}}`
  );
}
