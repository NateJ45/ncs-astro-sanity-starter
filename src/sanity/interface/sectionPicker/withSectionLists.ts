// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care.
// Gives every page-builder list the interface's own input ("Add a section", card rows), a wide
// section window, and turns off Sanity's second way of adding one. Done to the built schema, so
// no schema file has to change and `editor.sections: false` puts everything back. Nothing about
// the stored content moves: options and inputs only, so `npm run typegen` gives the same types.
import { sectionEditorOn } from '../../../lib/studio-interface';
import { PageBuilderInput } from './PageBuilderInput';

interface FieldLike {
  type?: string;
  of?: { type?: string; name?: string }[];
  options?: Record<string, unknown>;
  components?: Record<string, unknown>;
}

/** A list is a sections list when anything it takes is a `...Section` type. */
const isSectionList = (f: FieldLike) =>
  f.type === 'array' && (f.of ?? []).some((m) => /[a-z]Section$/.test(m.name ?? m.type ?? ''));

export function withSectionLists<T>(types: T[]): T[] {
  if (!sectionEditorOn()) return types;
  return types.map((raw) => {
    const t = raw as { fields?: FieldLike[] };
    if (!Array.isArray(t.fields) || !t.fields.some(isSectionList)) return raw;
    const fields = t.fields.map((f) =>
      isSectionList(f)
        ? {
            ...f,
            options: {
              ...f.options,
              modal: { type: 'dialog', width: 2 },
              disableActions: ['add', 'addBefore', 'addAfter', 'copy'],
              collapseItemsAfter: false,
            },
            components: { ...f.components, input: PageBuilderInput },
          }
        : f,
    );
    return { ...t, fields } as T;
  });
}
