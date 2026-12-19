// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// A list of links to other documents ("related posts") comes back from Sanity with a null where
// a linked document was deleted or is not published. One `item.title` on that null stops the
// whole build (PORTS.md card 245). sanityFetch() passes every answer through this, so no page
// has to remember. Unit-tested in sanity-gaps.test.ts.

/** The same answer with the empty places taken out of every list in it. */
export function withoutGaps<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.filter((v) => v !== null && v !== undefined).map(withoutGaps) as T;
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withoutGaps(v)])) as T;
  }
  return value;
}
