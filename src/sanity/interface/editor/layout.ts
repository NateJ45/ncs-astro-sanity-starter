// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Two-column editor: which field sits in which card, for one document type
// =============================================================================
// Worked out from the type's own field names (deriveEditorLayout in
// src/lib/editor-layout.ts, unit tested), with the site's say on top:
// `editor.layouts` and `editor.plain` in src/sanity/studioInterface.config.ts.
// Only presentation: nothing here touches the schema or data.
// =============================================================================

import { deriveEditorLayout, type TypeEditorLayout } from '../../../lib/editor-layout';
import { ui } from '../../../lib/studio-interface';
import { withTrailingSlash } from '../../../lib/href';
import { pathForDoc } from '../../urls';

export type { TypeEditorLayout };

/** The cards for a type, or null when it keeps the one-column form. */
export function layoutFor(type: string, fields: readonly string[]): TypeEditorLayout | null {
  const { plain, layouts } = ui().editor ?? {};
  if (plain?.includes(type)) return null;
  return deriveEditorLayout(fields, layouts?.[type]);
}

/** The names of a schema type's fields (an empty list for anything that is not an object). */
export const fieldNamesOf = (schemaType: unknown): string[] =>
  ((schemaType as { fields?: { name: string }[] } | undefined)?.fields ?? []).map((f) => f.name);

/** The document's public address path, or null when it has none yet. */
export function livePathFor(type: string, doc: { slug?: { current?: string } } | undefined) {
  const path = pathForDoc(type, doc);
  return path ? withTrailingSlash(path) : null;
}
