// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// What the section list (PageBuilderInput) tells its rows
// =============================================================================
// The card rows and the "+ Add a section here" lines are drawn by an item
// component (SectionListItem.tsx) that the Studio renders for EVERY array row.
// It only changes a row whose parent list is the one that provided this
// context, which is why the list's path travels with it: a list inside a
// section (the cards of a Cards block, say) sits under the same context but
// has a different path, so its rows stay exactly as Sanity draws them.
// =============================================================================

import { createContext } from 'react';
import type { Path, ValidationMarker } from 'sanity';

export interface SectionListContextValue {
  /** The path of the sections list this context belongs to. */
  path: Path;
  /** How many sections the list holds. */
  count: number;
  /** Opens the "Add a section" dialog for a slot: 0 is the top, `count` the end. */
  openAt: (slot: number) => void;
  /** The problems inside one section, by its _key (from the document's validation). */
  problemsFor: (key: string) => ValidationMarker[];
  /** False when the list cannot be changed (read-only, or no permission). */
  canAdd: boolean;
  /** True when the list holds as many as its schema takes: rows still move, nothing is added. */
  full?: boolean;
  /** The list's section keys in their order right now (a row's number is read from this, never cached). */
  keys?: string[];
  /** Moves a section through the array's own patch (the same call a drag makes). */
  moveItem?: (event: { fromIndex: number; toIndex: number }) => void;
  /** Hides (sets `hidden`) or shows (unsets it) one section, through the array's own patch. */
  setHidden?: (key: string, hidden: boolean) => void;
}

export const SectionListContext = createContext<SectionListContextValue | null>(null);

/** Two Sanity paths name the same place (keyed segments compare by key). */
export function samePath(a: Path, b: Path): boolean {
  if (a.length !== b.length) return false;
  return a.every((seg, i) => {
    const other = b[i];
    if (typeof seg === 'object' && seg !== null && typeof other === 'object' && other !== null) {
      return '_key' in seg && '_key' in other ? seg._key === other._key : false;
    }
    return seg === other;
  });
}
