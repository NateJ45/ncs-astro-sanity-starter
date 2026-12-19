// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// Which fields are a page's list of sections, and which sections a page may be offered.
// Used by src/sanity/interface/sectionPicker/. The site's choices are `sections.lists` and
// `sections.allow` in src/sanity/studioInterface.config.ts.

export interface ListField {
  name?: string;
  type?: string;
  of?: { type?: string; name?: string }[];
}

const endsInSection = (f: ListField) =>
  f.type === 'array' && (f.of ?? []).some((m) => /[a-z]Section$/.test(m.name ?? m.type ?? ''));

/** Types Sanity brings, or an inline object: a list holding one is not a list of sections. */
const PLAIN = new Set(
  'block,object,image,file,reference,crossDatasetReference,globalDocumentReference,slug,geopoint,string,text,number,boolean,date,datetime,url,email'.split(
    ',',
  ),
);
const onlyNamedBlocks = (f: ListField) =>
  f.type === 'array' &&
  (f.of ?? []).length > 0 &&
  (f.of ?? []).every((m) => !PLAIN.has(m.name ?? m.type ?? 'object'));

/**
 * A test for "is this field a list of sections?", for one Studio's document types. Yes when it
 * takes a `...Section` type; when the site names the field in `lists`; or when the field has the
 * same name as such a list on another type and holds only named blocks (a page whose blocks are
 * all called something else, like `aboutIntro`).
 */
export function sectionListTest(
  types: { fields?: ListField[] }[],
  lists: string[] = [],
): (f: ListField) => boolean {
  const names = new Set<string>();
  for (const t of types)
    for (const f of Array.isArray(t.fields) ? t.fields : [])
      if (f.name && endsInSection(f)) names.add(f.name);
  return (f) =>
    endsInSection(f) ||
    (f.type === 'array' && !!f.name && lists.includes(f.name)) ||
    (!!f.name && names.has(f.name) && onlyNamedBlocks(f));
}

/** The names of every section type: `...Section` objects, and whatever a list of sections takes. */
export function sectionTypeNames(
  types: { name?: string; type?: string; fields?: ListField[] }[],
  lists: string[] = [],
): Set<string> {
  const isList = sectionListTest(types, lists);
  const out = new Set<string>();
  for (const t of types) {
    if (t.type === 'object' && t.name?.endsWith('Section')) out.add(t.name);
    for (const f of Array.isArray(t.fields) ? t.fields : [])
      if (isList(f))
        for (const m of f.of ?? []) {
          const name = m.name ?? m.type;
          if (name && !PLAIN.has(name)) out.add(name);
        }
  }
  return out;
}

/** The page a list belongs to, as `sections.allow` sees it. */
export interface SectionPage {
  /** The document type: `page`, `homePage`. */
  type: string;
  /** Its id without `drafts.`. */
  id: string;
  slug?: string;
  /** The name of the list field: `pageBuilder`. */
  list: string;
  /** The section types already on the page. */
  present: string[];
}

/**
 * The section types on offer: what the schema takes, cut down to the site's limit. No limit (or
 * `undefined` for this page) offers them all. Only what can be ADDED changes: sections already
 * on the page stay, and stay editable.
 */
export function offeredSections(
  schema: string[],
  page: SectionPage,
  allow?: (page: SectionPage) => string[] | undefined,
): string[] {
  const limit = allow?.(page);
  return limit ? schema.filter((t) => limit.includes(t)) : schema;
}
