// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// =============================================================================
// page-title.ts - a page always has a title, even when the entry has none (card 246)
// =============================================================================
// An editor can publish a post with its title empty. BaseLayout used to read `title.endsWith()`
// straight off that, so one untitled post stopped the whole website from updating.
// =============================================================================

/** The first value that is real text. An empty box, spaces, null and a wrong type are all skipped. */
export function firstText(...values: unknown[]): string | undefined {
  for (const v of values) {
    if (typeof v === 'string' && v.trim()) return v;
  }
  return undefined;
}

/**
 * The words for the browser tab and search results.
 * `clean` is the title without the site's name on the end; `full` has the name once. A title that
 * already says the site's name anywhere is left as it is. No title at all gives the site's name.
 * `mark` is what this site puts between the two; a title typed with the other mark is tidied too.
 */
export function pageTitle(
  title: unknown,
  siteName: string,
  mark: '—' | '|' = '—',
): { clean: string; full: string } {
  const given = firstText(title) ?? siteName;
  const suffix = [` — ${siteName}`, ` | ${siteName}`].find((s) => given.endsWith(s)) ?? '';
  const cut = given.slice(0, given.length - suffix.length);
  const clean = cut.trim() ? cut : siteName;
  const named = clean.toLowerCase().includes(siteName.toLowerCase());
  return { clean, full: named ? clean : `${clean} ${mark} ${siteName}` };
}
