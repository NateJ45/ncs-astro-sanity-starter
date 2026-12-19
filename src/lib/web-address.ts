// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// =============================================================================
// web-address - what may be in an address, in one place (PORTS.md card 245)
// =============================================================================
// One bad address once stopped a whole site from updating. A post was published at
// "Christmas Eve 2026", its address was corrected, and the Studio filed the old one as a
// redirect. A line of Cloudflare's _redirects file is split on spaces, so Cloudflare refused
// that upload and every one after it.
//
// These are the rules everything shares:
//   - every slug field in the Studio (src/sanity/addressRule.ts);
//   - the Redirect form, and the redirect the Studio files by itself on a rename;
//   - the build (redirects.ts) and the Checkup (studio-checkup-addresses.ts).
// The last word is deploy-files.ts, which reads the finished file after every build.
//
// Each function returns a sentence for the editor, or null when the value is fine.
// Pure string work, unit-tested in web-address.test.ts.
// =============================================================================

/** Small letters and numbers, in groups joined by dashes. */
const SHAPE = /^[a-z0-9]+(?:-+[a-z0-9]+)*$/;

/** The nearest good address to what was typed: "Christmas Eve 2026" gives "christmas-eve-2026". */
export function tidyAddress(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96)
    .replace(/-+$/, '');
}

/** The address text from a slug field, whichever of the two shapes the site stores. */
export function addressOf(slug: unknown): string {
  if (typeof slug === 'string') return slug;
  const current = (slug as { current?: unknown } | null | undefined)?.current;
  return typeof current === 'string' ? current : '';
}

/** What is wrong with the end of a page's address, or null. Empty is not checked here. */
export function addressProblem(value: string): string | null {
  if (!value || SHAPE.test(value)) return null;
  const better = tidyAddress(value);
  const instead = better ? ` Try "${better}".` : ' Click Generate to make one.';
  if (/\s/.test(value)) return `A web address cannot have spaces.${instead}`;
  if (value.includes('/')) return `Leave out the slashes: type only the last part.${instead}`;
  return `Use only small letters, numbers and dashes.${instead}`;
}

/**
 * Can a page be built at this address? Untidy ones can (people have those links), but a slash,
 * a percent sign or a 300-letter address stops the whole build. Every getStaticPaths that reads
 * an address from Sanity filters with this, so that one page is left out instead.
 */
export function buildableAddress(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value === value.trim().normalize() &&
    !/^\.+$|[\\/?#%[\]<>"|*:\p{Cc}]/u.test(value) &&
    value.length > 0 &&
    new TextEncoder().encode(value).length <= 200
  );
}

/** "/50%" is not a readable address: a percent sign must start a code such as %20. */
function readable(path: string): boolean {
  try {
    decodeURIComponent(path);
    return true;
  } catch {
    return false;
  }
}

const pathOnly = (value: string) =>
  `/${value.trim().split(/[?#]/)[0]}`.replace(/\/{2,}/g, '/').replace(/(.)\/+$/, '$1');

/** What is wrong with the OLD address of a redirect, or null. */
export function redirectFromProblem(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return 'Type the old address.';
  const from = value.trim();
  if (!from.startsWith('/') || from.startsWith('//'))
    return 'Start with one slash, like "/old-page".';
  if (/\s/.test(from)) return 'An address with a space in it cannot be forwarded.';
  if (/[[\]]/.test(from)) return 'An address with square brackets in it cannot be forwarded.';
  if (!readable(from)) return 'An address with a stray % in it cannot be forwarded.';
  // "/?p=12" is the home page too: only the part before the question mark is matched.
  if (pathOnly(from) === '/') return 'That is your home page, so it cannot be forwarded.';
  if (from.length > 400) return 'That address is too long to forward.';
  return null;
}

/** What is wrong with where a redirect goes, or null. `from` is its old address, when known. */
export function redirectToProblem(value: unknown, from?: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return 'Type where to send people.';
  const to = value.trim();
  if (/\s/.test(to)) return 'An address cannot have a space in it.';
  // Cloudflare refuses a plain http:// destination.
  if (/^http:\/\//i.test(to)) return 'Start it with https:// instead of http://.';
  if (/^https:\/\//i.test(to)) {
    try {
      new URL(to);
    } catch {
      return 'That web address does not look right. Copy it again from your browser.';
    }
  } else if (!to.startsWith('/') || to.startsWith('//')) {
    return 'Use an address like "/contact", or a whole one starting with https://.';
  } else if (/[[\]]/.test(to) || !readable(to)) {
    return 'That address has a character in it that cannot be used, such as % or a bracket.';
  } else if (typeof from === 'string' && pathOnly(from) === pathOnly(to)) {
    return 'The old and new addresses are the same.';
  }
  if (to.length > 500) return 'That address is too long to forward to.';
  return null;
}
