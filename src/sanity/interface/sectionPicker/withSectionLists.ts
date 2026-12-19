// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care.
// Gives every page-builder list the interface's own input ("Add a section", card rows), a wide
// section window, and turns off Sanity's second way of adding one. Done to the built schema, so
// no schema file has to change and `editor.sections: false` puts everything back. Nothing about
// the stored content moves: options and inputs only, so `npm run typegen` gives the same types.
//
// THIS REPLACES THE FIELD'S OWN INPUT. A site whose input also hid some sections says so in
// `sections.allow` (studioInterface.config.ts), or wraps the result of `studio.types(...)`; see
// "Limits on a page's sections" in docs/agent/studio-interface.md.
import { sectionListTest, type ListField } from '../../../lib/section-lists';
import { sectionEditorOn, ui } from '../../../lib/studio-interface';
import { PageBuilderInput } from './PageBuilderInput';

interface FieldLike extends ListField {
  options?: Record<string, unknown>;
  components?: Record<string, unknown>;
}

export function withSectionLists<T>(types: T[]): T[] {
  if (!sectionEditorOn()) return types;
  const isSectionList = sectionListTest(types as { fields?: ListField[] }[], ui().sections?.lists);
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
              // Not 'add': that also takes Paste away. PageBuilderInput leaves Sanity's button out.
              disableActions: ['addBefore', 'addAfter'],
              collapseItemsAfter: false,
            },
            components: { ...f.components, input: PageBuilderInput },
          }
        : f,
    );
    return { ...t, fields } as T;
  });
}
