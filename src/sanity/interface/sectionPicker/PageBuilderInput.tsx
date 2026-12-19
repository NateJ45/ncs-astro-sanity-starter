// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// PageBuilderInput - a page's sections list, with "Add a section"
// =============================================================================
// Part of the authoring kit (PORTS.md card 109). It wraps
// Sanity's own array input, so dragging to reorder, the "..." menu (duplicate,
// copy, remove) and opening a section to edit it all work as they always have,
// and adds:
//
//   - "Add a section", a big button under the list, and a "+ Add a section
//     here" line above every row (SectionListItem.tsx).
//     Both open the Add a section dialog (AddSectionDialog.tsx)
//     for that spot, so a section can go straight into the middle of a page.
//   - Saved sections inside that dialog, as their own category, in place of
//     the old separate "Insert a saved section" button.
//   - Card rows: the rows show a picture, the section's heading and its
//     problems in words, with the field named ("Goal amount is missing"), and
//     Move up / Move down buttons beside each row (the context below hands
//     each row what it needs: the live keys and the array's own move call).
//
// There is one way to add a section, not two: Sanity's own "Add item" button is left
// out below, and its add-before and add-after menu items by `disableActions`
// (withSectionLists.ts). Copy on a row and Paste on the list stay, so a section
// can go from one page to another.
//
// HOW A SECTION GOES IN. Through Sanity's own insert (`onInsert`), keyed to the
// section it goes next to (insertTarget in src/lib/section-picker.ts). That is
// the same call Sanity's menu made, so a new section gets exactly the starting
// content (its initialValue) and the kind of key it always did, and opens for
// editing. A saved section goes in as a COPY (fresh keys, its own from then on)
// or SYNCED (one section pointing at it); both skip the starting content,
// because they arrive filled in.
//
// WHAT IS ON OFFER. The schema's types, cut down by the site's own `sections.allow`
// (src/lib/section-lists.ts). An input of the site's own may also render this one with
// a narrowed `schemaType`; both are kept working on purpose.
// =============================================================================

import { useCallback, useMemo, useState, type ComponentType, type ReactNode } from 'react';
import {
  useClient,
  set,
  unset,
  useFormValue,
  type ArrayOfObjectsInputProps,
  type ObjectSchemaType,
  type ValidationMarker,
} from 'sanity';
import { useDocumentPane } from '../internals';
import { AddIcon } from '@sanity/icons/Add';
import {
  patternCopies,
  randomKey,
  syncedBlockFor,
  type Pattern,
  type PatternDoc,
} from '../../../lib/authoring';
import {
  describeSection,
  fieldTitleForPath,
  insertTarget,
  problemMessage,
  markerName,
  sectionHeadline,
  slotLabel,
  suggestSections,
  type FieldTypeLike,
} from '../../../lib/section-picker';
import { fullNote, listMax, offeredSections } from '../../../lib/section-lists';
import { ui } from '../../../lib/studio-interface';
import { AddSectionDialog, type PickerGroup, type PickerType } from './AddSectionDialog';
import { SectionListContext, type SectionListContextValue } from './context';
import { useSectionPickerStyles } from './picker.css';
import { usePasteLimits } from './usePasteLimits';

type Section = { _key: string; _type?: string } & Record<string, unknown>;

const NO_MARKERS: ValidationMarker[] = [];
const API = { apiVersion: '2025-01-01' } as const;
const SAVED_QUERY = '*[_type == "sectionPreset"] | order(title asc){ _id, title, note, section }';

/**
 * The open document's validation, when there is a document pane around this
 * input (the desk and the live preview's edit panel both have one). Elsewhere
 * there is none, and the rows simply show no problem line.
 */
function useDocumentMarkers(): ValidationMarker[] {
  try {
    return useDocumentPane().validation ?? NO_MARKERS;
  } catch {
    return NO_MARKERS;
  }
}

/** In place of Sanity's "Add item" button. */
const NoAddButton = () => null;

const startsWith = (path: unknown[], prefix: unknown[]) =>
  prefix.every((seg, i) => {
    const other = path[i];
    if (seg && typeof seg === 'object' && other && typeof other === 'object') {
      return (seg as { _key?: string })._key === (other as { _key?: string })._key;
    }
    return seg === other;
  });

export function PageBuilderInput(props: ArrayOfObjectsInputProps) {
  const { schemaType, readOnly, path, onInsert, onItemMove, onChange } = props;
  useSectionPickerStyles();
  const sections = useMemo(() => (props.value ?? []) as Section[], [props.value]);
  const [slot, setSlot] = useState<number | null>(null);
  const client = useClient(API);
  const loadSaved = useCallback(() => client.fetch<PatternDoc[]>(SAVED_QUERY), [client]);

  // The page this list belongs to, for the suggestions.
  const docType = useFormValue(['_type']) as string | undefined;
  const docId = useFormValue(['_id']) as string | undefined;
  const slug = (useFormValue(['slug']) as { current?: string } | undefined)?.current;
  const title = useFormValue(['title']) as string | undefined;

  const memberTypes = useMemo(() => (schemaType.of ?? []) as ObjectSchemaType[], [schemaType.of]);
  const present = useMemo(() => sections.map((s) => s._type ?? ''), [sections]);
  const list = String(path[path.length - 1] ?? '');
  const allowed = useMemo(
    () =>
      offeredSections(
        memberTypes.map((t) => t.name),
        { type: docType ?? '', id: (docId ?? '').replace(/^drafts\./, ''), slug, list, present },
        ui().sections?.allow,
      ),
    [memberTypes, docType, docId, slug, list, present],
  );
  const max = useMemo(() => listMax(schemaType), [schemaType]);
  const room = max === undefined ? Infinity : Math.max(0, max - sections.length);
  usePasteLimits({ list, allowed, present, max }, path.length !== 1);
  const acceptsSynced = memberTypes.some((t) => t.name === 'syncedSection');

  // What the dialog offers: every type but the synced section (that one is
  // added from a saved section, under Saved sections), with its icon.
  const types = useMemo<PickerType[]>(
    () =>
      memberTypes
        .filter((t) => t.name !== 'syncedSection' && allowed.includes(t.name))
        .map((t) => {
          const Icon = t.icon as ComponentType | undefined;
          const icon: ReactNode = typeof Icon === 'function' ? <Icon /> : undefined;
          return { name: t.name, title: t.title, icon };
        }),
    [memberTypes, allowed],
  );
  const groups = useMemo<PickerGroup[]>(
    () =>
      (schemaType.options?.insertMenu?.groups ?? []).map((g) => ({
        name: g.name,
        title: g.title ?? g.name,
        of: g.of ?? [],
      })),
    [schemaType.options],
  );

  const suggestions = useMemo(
    () => suggestSections({ docType, slug, title, present, allowed }),
    [docType, slug, title, present, allowed],
  );

  // Each row's problems, from the document's validation (field errors and the
  // page builder's own warnings alike).
  const markers = useDocumentMarkers();
  // A bare "Required" is rewritten to name its field: "Goal amount is missing".
  const problemsFor = useCallback(
    (key: string) => {
      const prefix = [...path, { _key: key }];
      const type = memberTypes.find((t) => t.name === sections.find((s) => s._key === key)?._type);
      return markers
        .filter((m) => m.path.length >= prefix.length && startsWith(m.path, prefix))
        .map((m) => ({
          ...m,
          message: problemMessage(
            m.message,
            fieldTitleForPath(type as unknown as FieldTypeLike, m.path.slice(prefix.length)),
          ),
        }));
    },
    [markers, path, memberTypes, sections],
  );

  const canAdd = !readOnly;
  const keys = useMemo(() => sections.map((s) => s._key), [sections]);
  // "Hide from visitors" / "Show to visitors": sets or unsets the section's own `hidden`
  // through the array's patch, the same call a field edit makes. Showing UNSETS it, so a section
  // that was never hidden never gains a stored `false`.
  const setHidden = useCallback(
    (key: string, hidden: boolean) =>
      onChange(hidden ? set(true, [{ _key: key }, 'hidden']) : unset([{ _key: key }, 'hidden'])),
    [onChange],
  );
  const context = useMemo<SectionListContextValue>(
    () => ({
      path,
      count: sections.length,
      openAt: setSlot,
      problemsFor,
      canAdd,
      full: room === 0,
      keys,
      moveItem: onItemMove,
      setHidden,
    }),
    [path, sections.length, problemsFor, canAdd, room, keys, onItemMove, setHidden],
  );

  // Where the dialog will put it, in words: "between Welcome and Visit".
  const names = useMemo(
    () =>
      sections.map(
        (s) =>
          sectionHeadline(s, 40) ||
          markerName(
            s,
            memberTypes.find((t) => t.name === s._type),
          ) ||
          describeSection(s._type ?? '').name,
      ),
    [sections, memberTypes],
  );

  const put = useCallback(
    (items: Section[], opts: { fresh: boolean }) => {
      if (slot === null) return;
      const target = insertTarget(
        sections.map((s) => s._key),
        slot,
      );
      setSlot(null);
      onInsert({
        items,
        position: target.position,
        referenceItem: target.referenceItem,
        // A new section gets its starting content and opens for editing, as
        // Sanity's own menu did; a saved one arrives filled in and stays shut.
        skipInitialValue: !opts.fresh,
        open: opts.fresh,
      });
    },
    [slot, sections, onInsert],
  );

  return (
    <SectionListContext.Provider value={context}>
      <div style={{ display: 'grid', gap: 12 }} data-tour="page-sections">
        {props.renderDefault({ ...props, arrayFunctions: NoAddButton })}
        {canAdd && room === 0 && max !== undefined && <p className="slc-full">{fullNote(max)}</p>}
        {canAdd && room > 0 && (
          <button
            type="button"
            className="slc-end"
            data-tour="page-add-section"
            onClick={() => setSlot(sections.length)}
          >
            <AddIcon aria-hidden />
            {sections.length === 0 ? 'Add the first section' : 'Add a section'}
          </button>
        )}
      </div>
      {slot !== null && (
        <AddSectionDialog
          types={types}
          groups={groups}
          suggestions={suggestions}
          where={slotLabel(names, slot)}
          allowed={allowed}
          acceptsSynced={acceptsSynced}
          room={room}
          excludePresetId={docType === 'sectionPreset' ? docId : undefined}
          loadSaved={loadSaved}
          onAddType={(type) => put([{ _type: type, _key: randomKey() }], { fresh: true })}
          onAddCopy={(p: Pattern) => put(patternCopies(p) as Section[], { fresh: false })}
          onAddSynced={(p: Pattern) => put([syncedBlockFor(p) as Section], { fresh: false })}
          onClose={() => setSlot(null)}
        />
      )}
    </SectionListContext.Provider>
  );
}
