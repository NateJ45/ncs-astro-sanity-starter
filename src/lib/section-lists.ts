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

/** The most sections a list may hold, from its schema (`rule.max(12)`), or undefined. */
export function listMax(listType: unknown): number | undefined {
  const rules = (listType as { validation?: unknown } | null | undefined)?.validation;
  for (const rule of Array.isArray(rules) ? rules : [rules]) {
    const specs = (rule as { _rules?: { flag?: string; constraint?: unknown }[] } | null)?._rules;
    for (const s of Array.isArray(specs) ? specs : [])
      if (s.flag === 'max' && typeof s.constraint === 'number') return s.constraint;
  }
  return undefined;
}

export const fullNote = (max: number): string =>
  `There is room for ${max} sections here, and all ${max} are used. Remove one to add another.`;

/** One sections list on the open document, as a paste is checked against it. */
export interface PasteTarget {
  /** The name of the list field on the document. */
  list: string;
  /** What the list offers (offeredSections). */
  allowed: string[];
  /** The types on the page now. */
  present: string[];
  max?: number;
}

interface PastePatch {
  type?: string;
  path?: readonly unknown[];
  items?: readonly unknown[];
  value?: unknown;
}

/**
 * Why a paste may not go in: section types the page is not offered, or no room. Null when it may.
 * Sanity makes the paste; this only reads the change it is about to make. Adding a section follows
 * the limit. Replacing the whole list, or the whole page, may keep types the page already holds.
 */
export function pasteRefusal(
  patches: readonly PastePatch[],
  target: PasteTarget,
): { types: string[] } | { full: number } | null {
  const { list, allowed, present, max } = target;
  const typesIn = (items: unknown) =>
    (Array.isArray(items) ? items : []).map((i) => String((i as { _type?: unknown })?._type ?? ''));
  let count = present.length;
  const refused = new Set<string>();
  for (const p of patches) {
    // Sanity writes the place of an added item as one string, `pageBuilder[-1]`.
    const path = (p.path ?? []).flatMap((s) => {
      const at = typeof s === 'string' ? /^([^[]+)(\[.*\])$/.exec(s) : null;
      return at ? [at[1], at[2]] : [s];
    });
    let incoming: string[] | null = null;
    let fine = allowed;
    if (p.type === 'insert' && path.length === 2 && path[0] === list) {
      incoming = typesIn(p.items);
      count += incoming.length;
    } else if (p.type === 'set' && path.length < 2 && (path.length === 0 || path[0] === list)) {
      const value = path.length ? p.value : (p.value as Record<string, unknown> | null)?.[list];
      if (!Array.isArray(value)) continue;
      incoming = typesIn(value);
      count = incoming.length;
      fine = [...allowed, ...present];
    }
    for (const t of incoming ?? []) if (!fine.includes(t)) refused.add(t);
  }
  if (refused.size) return { types: [...refused] };
  return max !== undefined && count > max && count > present.length ? { full: max } : null;
}
