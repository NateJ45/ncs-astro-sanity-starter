// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// Joins class names, skipping empty ones. Used instead of template strings with a leading
// space, which the Tailwind prettier plugin trims.
export const cx = (...names: (string | false | null | undefined)[]): string =>
  names.filter(Boolean).join(' ');
