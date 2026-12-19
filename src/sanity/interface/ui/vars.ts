// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// The interface's CSS variables: the brand's colors, fonts and corners, as --si-*
// =============================================================================
// Written once by the shell (shell/Shell.tsx) on :root, so dialogs and menus drawn
// outside the Studio's own box still have them. Every value comes from
// brand/brand.config.json unless the site's config (studioInterface.config.ts:
// colors, type, menu.width) says otherwise. The math is
// src/lib/studio-interface-palette.ts.
// =============================================================================

import brand from '../../../../brand/brand.config.json';
import { HEADING_WEIGHT, STUDIO_COLORS } from '../../studioTheme';
import { cornerSizes, menuSettings, ui } from '../../../lib/studio-interface';
import { fieldTextCss } from '../../../lib/studio-field-text';
import { interfaceColors, paletteCss } from '../../../lib/studio-interface-palette';

type Palette = Record<string, string | undefined>;
interface BrandParts {
  palette?: { light?: Palette; dark?: Palette };
  radius?: unknown;
  studio?: { fonts?: { display?: string; body?: string } };
}

/** "0.5rem" or "8px" in pixels. */
function pixels(v: unknown): number {
  const m = /^([\d.]+)(rem|px)?$/.exec(typeof v === 'string' ? v.trim() : '');
  return m ? Number(m[1]) * (m[2] === 'px' ? 1 : 16) : 8;
}

/** The same CSS with its type a step larger (type.scale), for a site whose editors asked. */
export function atScale(css: string): string {
  const scale = ui().type?.scale ?? 1;
  if (scale === 1) return css;
  return css.replace(
    /(font-size:|font:(?:italic )?\d+ )([\d.]+)px/g,
    (_, before: string, n: string) => `${before}${Math.round(Number(n) * scale * 10) / 10}px`,
  );
}

/** The whole stylesheet of variables, light and dark. */
export function interfaceVars(): string {
  const b = brand as unknown as BrandParts;
  const { colors, type = {} } = ui();
  const menu = menuSettings();
  const corners = Math.min(28, Math.max(0, type.corners ?? Math.round(pixels(b.radius) * 1.5)));
  const weight = type.headingWeight ?? HEADING_WEIGHT ?? 600;
  const body = type.body ?? b.studio?.fonts?.body ?? 'system-ui, sans-serif';
  const display = type.display ?? b.studio?.fonts?.display ?? body;
  const input = {
    // The Studio theme's own page colors, so Home, the tables and Sanity's forms share one ground.
    light: { ...b.palette?.light, '--background': STUDIO_COLORS.white },
    dark: { ...b.palette?.dark, '--background': STUDIO_COLORS.black },
    chrome: STUDIO_COLORS.chrome.bg,
  };
  const corner = cornerSizes(type, corners);
  const palette = paletteCss(input, menu.treatment, colors);
  // Field labels and help text, which Sanity draws outside the theme (studio-field-text.ts).
  const fieldText = fieldTextCss(
    interfaceColors(input, 'light', menu.treatment, colors?.light),
    interfaceColors(input, 'dark', menu.treatment, colors?.dark),
    type.scale,
  );
  // The kit's pieces inside the interface (KitScope sets its own look inline) take these colors too,
  // so a table and Home stand on one ground.
  const kit =
    `[data-si-shell] .ncs-ui{--ui-paper:var(--si-ground)!important;--ui-surface:var(--si-card)!important;` +
    `--ui-ink:var(--si-ink)!important;--ui-muted:var(--si-muted)!important;--ui-rule:var(--si-rule)!important;` +
    `--ui-radius:var(--si-r-md)!important;--ui-display-weight:var(--si-heading-weight)!important}\n`;
  return (
    `${palette}\n:root{--si-body:${body};--si-display:${display};--si-heading-weight:${weight};` +
    `--si-r-md:${corner.card}px;--si-r-sm:${corner.button}px;--si-r-pic:${corner.picture}px;--si-menu-width:${menu.width}px;--si-scale:${type.scale ?? 1};--si-menu-texture:${ui().menu?.texture ?? 'none'}}\n${kit}${fieldText}`
  );
}
