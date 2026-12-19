// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// Hide this section: the pure rule
// =============================================================================
// Every page-builder section carries an optional `hidden` boolean (the Studio's
// "Hide this section", added to every section type by
// src/sanity/schemaTypes/_hiddenField.ts). An absent value means shown: nothing
// is ever written to existing content, and only an explicit `true` hides.
//
//   - The public site drops a hidden section before anything else looks at the
//     list, so it leaves no band, no rule, no step in the colour cadence and no
//     entry in "On this page". SectionRenderer and HomeBoard call these.
//   - The live preview keeps it (dimmed, with a label) so the editor can see
//     what they hid; SectionRenderer owns that.
//
// A synced section is one block that stands for several: hiding it hides what
// it shows, so `inheritHidden` passes the flag down before the list is expanded.
// =============================================================================

/** True only for an explicit `hidden: true`; absent, false or anything else is shown. */
export function isHidden(section: unknown): boolean {
  return (
    !!section && typeof section === 'object' && (section as { hidden?: unknown }).hidden === true
  );
}

/** The sections a visitor sees: the list without its hidden ones. Never mutates. */
export function withoutHidden<T>(sections: readonly T[] | null | undefined): T[] {
  return (sections ?? []).filter((s) => !isHidden(s));
}

/**
 * A hidden synced section marks the sections it shows as hidden too, so they
 * stay hidden once `expandSyncedSections` has swapped them in. Other sections
 * pass through untouched (same object).
 */
export function inheritHidden<T>(sections: readonly T[] | null | undefined): T[] {
  return (sections ?? []).map((s) => {
    if (!isHidden(s)) return s;
    const inner = (s as { sections?: unknown }).sections;
    if (!Array.isArray(inner)) return s;
    return {
      ...(s as object),
      sections: inner.map((c) =>
        c && typeof c === 'object' ? { ...(c as object), hidden: true } : c,
      ),
    } as T;
  });
}

/** The words on the "hide" button and menu item, for a section in its current state. */
export function hideActionLabel(hidden: boolean): string {
  return hidden ? 'Show to visitors' : 'Hide from visitors';
}

/** The tag a hidden section's row carries in the Studio. */
export const HIDDEN_TAG = 'Hidden';

/** The label a hidden section carries in the live preview. */
export const HIDDEN_PREVIEW_LABEL = 'Hidden from visitors';

/** Sections can be hidden only on a site whose section types carry the `hidden` field. */
export const hasHiddenField = (type: unknown): boolean =>
  ((type as { fields?: { name: string }[] } | undefined)?.fields ?? []).some(
    (f) => f.name === 'hidden',
  );
