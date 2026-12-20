// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// The Studio's large drawings: which one a screen shows (PORTS.md card 249)
// =============================================================================
// A site can have a small set of large drawings, one object each, for the top of its Studio
// Home, its empty lists, its first steps and its finished moments. This file is the store and
// the choosing, free of React and of Sanity so node --test can hold it. The drawing itself is
// src/sanity/LargeArt.tsx. A site with no set gets exactly the Studio it had.
//
// The files sit in the site's public/ folder, four for each object:
//   <object>-light.svg  <object>-dark.svg  <object>-light-small.svg  <object>-dark-small.svg
// The small cut is its own drawing for 48px (fewer, heavier lines), never the large one shrunk.
//
// With the Studio interface (card 241) the set is `largeArt` in studioInterface.config.ts. A
// site without it calls setLargeArt() in its sanity.config.ts.
// Plain addresses rather than imports, so the config still loads in scripts and tests.
// =============================================================================

/**
 * home   the greeting on Home
 * rest   nothing needs you
 * empty  a list with nothing in it yet
 * first  a first step: the welcome, the setup checklist
 * done   a finished job
 */
export const ART_MOMENTS = ['home', 'rest', 'empty', 'first', 'done'] as const;
export type ArtMoment = (typeof ART_MOMENTS)[number];

/** One object's four files. */
export interface ArtFiles {
  light: string;
  dark: string;
  smallLight: string;
  smallDark: string;
}

export interface LargeArtSet extends Partial<Record<ArtMoment, ArtFiles>> {
  /** An empty list's own drawing, by document type; any other list shows `empty`. */
  lists?: Record<string, ArtFiles>;
}

/** The four addresses of one object in a folder of public/. */
export function artFiles(folder: string, object: string): ArtFiles {
  const at = `${folder.replace(/\/+$/, '')}/${object}`;
  return {
    light: `${at}-light.svg`,
    dark: `${at}-dark.svg`,
    smallLight: `${at}-light-small.svg`,
    smallDark: `${at}-dark-small.svg`,
  };
}

/**
 * A whole set from one folder: the moments it has, and which object stands for which type's
 * empty list. largeArtFrom('/studio-art/large', ['home', 'rest'], { event: 'events' })
 */
export function largeArtFrom(
  folder: string,
  moments: readonly ArtMoment[] = ART_MOMENTS,
  lists: Record<string, string> = {},
): LargeArtSet {
  const set: LargeArtSet = {};
  for (const m of moments) set[m] = artFiles(folder, m);
  const own = Object.entries(lists).map(([type, object]) => [type, artFiles(folder, object)]);
  if (own.length) set.lists = Object.fromEntries(own) as Record<string, ArtFiles>;
  return set;
}

let current: LargeArtSet = {};

/** Set once, by studioInterface() or the site's own sanity.config.ts. */
export function setLargeArt(next: LargeArtSet | undefined): void {
  current = next ?? {};
}

/** The drawing for a moment, or null. An empty list passes its type and may have its own. */
export function largeArt(
  moment: ArtMoment,
  type?: string,
  set: LargeArtSet = current,
): ArtFiles | null {
  const own = moment === 'empty' && type ? set.lists?.[type] : undefined;
  return own ?? set[moment] ?? null;
}

/** The file for a cut and a color scheme. */
export function artFile(files: ArtFiles, scheme: 'light' | 'dark', small: boolean): string {
  if (small) return scheme === 'dark' ? files.smallDark : files.smallLight;
  return scheme === 'dark' ? files.dark : files.light;
}
