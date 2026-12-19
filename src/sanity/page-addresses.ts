// Safe to edit by hand
// =============================================================================
// Which addresses this website answers (PORTS.md card 248)
// =============================================================================
// The Checkup in the Studio looks here before it says "a link to a page that is not on the
// website", so a page missing from these lists becomes a false warning.
// src/lib/page-addresses.test.ts compares them with src/pages and names what is missing.
// Custom pages (the `page` type) need no line of their own.
// =============================================================================

/** Pages with one address of their own. */
export const FIXED_PAGES: string[] = [
  '/',
  '/about/', // scaffold: about
  '/services/', // scaffold: services
  '/process/', // scaffold: process
  '/faq/', // scaffold: faq
  '/journal/', // scaffold: journal
  '/contact/',
  '/privacy/',
  '/newsletter/',
];

/** Each document type with a page per document, and that page's address. */
export const PAGE_ROUTES: Record<string, (slug: string) => string> = {
  page: (slug) => `/${slug}/`,
  privatePage: (slug) => `/private/${slug}/`,
  journalEntry: (slug) => `/journal/${slug}/`, // scaffold: journal
  newsletter: (slug) => `/newsletter/${slug}/`,
};

/**
 * Files in src/pages the Checkup should not count as pages to link to, each with the reason.
 * '/search/*' means everything under /search/ but not that page itself.
 */
export const NOT_FOR_LINKS: Record<string, string> = {
  '/search/': 'Site search is off (src/data/site.ts). Move this to FIXED_PAGES when it is on.',
};
