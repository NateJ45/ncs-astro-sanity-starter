// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// PageOutline - the open page's sections, beside the live preview
// =============================================================================
// Shown in the left panel of the live preview (PreviewNavigator's "This page"
// tab), in the way Shopify's theme editor lists a page beside its preview:
//
//   - every section as a card row: the picture of its kind, its own heading,
//     its kind and place ("Opening banner, 1 of 9");
//   - click a row: the preview scrolls to that section and its editor opens
//     (Presentation's own `path` param, the same one a click in the preview sets);
//   - drag a row (or its handle with the arrow keys) to move it; Move up, Move
//     down, Duplicate, Add a section below and Remove in the row's "..." menu;
//   - a "+ Add a section" line in every gap and a big button at the end, which
//     open the same Add a section dialog the page form uses.
//
// WRITES. Every change is a patch on the page's DRAFT through the document's own
// patch operation (useDocumentOperation), the same path the form's array input
// takes: Sanity makes the draft from the published copy if there is none, the
// form beside the preview updates at once, and the preview follows through its
// usual channels (instant structure, then the refresh). Nothing here polls, and
// nothing here touches the preview's refresh loop. The patches themselves are
// built and unit-tested in src/lib/preview-outline.ts.
//
// Hide: where a site's sections have a `hidden` field, the row "..." menu has "Hide from visitors" / "Show to visitors", which
// sets or unsets the section's own `hidden` field (src/lib/section-hidden.ts); a hidden section's
// row is muted and carries a "Hidden" tag. Remove (with a confirm) and Duplicate cover the
// other jobs the in-canvas menu did.
// =============================================================================

import {
  Fragment,
  useCallback,
  useMemo,
  useState,
  type DragEvent,
  type KeyboardEvent,
} from 'react';
import { useClient, useSchema, type ArraySchemaType, type ObjectSchemaType } from 'sanity';
import { useDocumentOperation, useEditState, useResolveInitialValueForType } from '../internals';
import { useRouter } from 'sanity/router';
import { usePresentationParams } from 'sanity/presentation';
import { Button } from '@sanity/ui';
import { Menu, MenuButton, MenuDivider, MenuItem } from '@sanity/ui/menu';
import { useToast } from '@sanity/ui/toast';
import { AddIcon } from '@sanity/icons/Add';
import { ArrowDownIcon } from '@sanity/icons/ArrowDown';
import { ArrowUpIcon } from '@sanity/icons/ArrowUp';
import { CopyIcon } from '@sanity/icons/Copy';
import { DragHandleIcon } from '@sanity/icons/DragHandle';
import { EditIcon } from '@sanity/icons/Edit';
import { EyeClosedIcon } from '@sanity/icons/EyeClosed';
import { EyeOpenIcon } from '@sanity/icons/EyeOpen';
import { EllipsisHorizontalIcon } from '@sanity/icons/EllipsisHorizontal';
import { TrashIcon } from '@sanity/icons/Trash';
import {
  patternCopies,
  randomKey,
  freshKeys,
  syncedBlockFor,
  type Pattern,
  type PatternDoc,
} from '../../../lib/authoring';
import { fullNote, listMax, offeredSections } from '../../../lib/section-lists';
import { ui } from '../../../lib/studio-interface';
import { HIDDEN_TAG, hasHiddenField, hideActionLabel } from '../../../lib/section-hidden';
import {
  describeSection,
  markerName,
  sectionHeadline,
  slotLabel,
  suggestSections,
} from '../../../lib/section-picker';
import {
  activeSectionKey,
  duplicateSection,
  dropSlot,
  insertAtSlot,
  itemPath,
  moveBy,
  moveToSlot,
  outlineRows,
  removeSection,
  sectionCountLabel,
  setSectionHidden,
  type OutlinePatch,
  type OutlineRow,
  type OutlineSection,
} from '../../../lib/preview-outline';
import {
  AddSectionDialog,
  type PickerGroup,
  type PickerType,
} from '../sectionPicker/AddSectionDialog';
import { SectionThumb } from '../sectionPicker/SectionListItem';
import { usePreviewStyles } from './preview.css';

const API = { apiVersion: '2025-01-01' } as const;
const SAVED_QUERY = '*[_type == "sectionPreset"] | order(title asc){ _id, title, note, section }';

// -----------------------------------------------------------------------------
// The view: rows, gaps, the menu and the drag. Props only, so it can be drawn
// anywhere (and checked on its own).
// -----------------------------------------------------------------------------

export interface OutlineViewProps {
  pageLabel: string;
  rows: OutlineRow[];
  activeKey?: string;
  canEdit: boolean;
  busyKey?: string | null;
  onOpen: (key: string) => void;
  onMoveTo: (key: string, slot: number) => void;
  onMoveBy: (key: string, delta: -1 | 1) => void;
  onDuplicate: (key: string) => void;
  onRemove: (key: string) => void;
  /** Left out when the site's sections have no `hidden` field: the menu item then goes too. */
  onSetHidden?: (key: string, hidden: boolean) => void;
  onAddAt: (slot: number) => void;
}

function Gap({
  slot,
  total,
  canEdit,
  drop,
  onAdd,
  onDragOver,
  onDrop,
}: {
  slot: number;
  total: number;
  canEdit: boolean;
  drop: boolean;
  onAdd: () => void;
  onDragOver: (e: DragEvent) => void;
  onDrop: (e: DragEvent) => void;
}) {
  const label =
    slot === 0
      ? 'Add a section at the top'
      : slot === total
        ? 'Add a section at the end'
        : `Add a section between ${slot} and ${slot + 1}`;
  return (
    <li className="apo-gap" data-drop={drop} onDragOver={onDragOver} onDrop={onDrop}>
      {canEdit && (
        <button
          type="button"
          className="apo-gap__btn"
          onClick={onAdd}
          aria-label={label}
          data-tour="preview-add"
        >
          <AddIcon aria-hidden />
          Add
        </button>
      )}
    </li>
  );
}

export function OutlineView(props: OutlineViewProps) {
  const { pageLabel, rows, activeKey, canEdit, busyKey } = props;
  usePreviewStyles();
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [dropAt, setDropAt] = useState<number | null>(null);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const total = rows.length;
  const dragIndex = dragKey ? rows.findIndex((r) => r.key === dragKey) : -1;

  // A drop line only where the move would change something.
  const showDrop = (slot: number) =>
    dropAt === slot && dragIndex >= 0 && slot !== dragIndex && slot !== dragIndex + 1;

  const endDrag = () => {
    setDragKey(null);
    setDropAt(null);
  };
  const drop = (e: DragEvent) => {
    e.preventDefault();
    if (dragKey && dropAt !== null) props.onMoveTo(dragKey, dropAt);
    endDrag();
  };
  const overGap = (slot: number) => (e: DragEvent) => {
    if (!dragKey) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dropAt !== slot) setDropAt(slot);
  };
  const overRow = (index: number) => (e: DragEvent<HTMLLIElement>) => {
    if (!dragKey) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const r = e.currentTarget.getBoundingClientRect();
    const slot = dropSlot(index, e.clientY - r.top, r.height);
    if (dropAt !== slot) setDropAt(slot);
  };
  const handleKeys = (key: string) => (e: KeyboardEvent) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      props.onMoveBy(key, e.key === 'ArrowUp' ? -1 : 1);
    }
  };

  return (
    <div className="apo" aria-label={`Sections on ${pageLabel}`} data-tour="preview-outline">
      <div className="apo-head">
        <p className="apo-title">{pageLabel}</p>
        <p className="apo-sub">
          {sectionCountLabel(total)}
          {total > 0 ? '. Click one to change it.' : ''}
        </p>
      </div>
      <ol className="apo-list">
        {rows.map((row, i) => (
          <Fragment key={row.key}>
            {
              <Gap
                slot={i}
                total={total}
                canEdit={canEdit}
                drop={showDrop(i)}
                onAdd={() => props.onAddAt(i)}
                onDragOver={overGap(i)}
                onDrop={drop}
              />
            }
            {confirmKey === row.key ? (
              <li className="apo-confirm" role="alert">
                <span>
                  Remove <strong>{row.headline || row.name}</strong> from this page? The website
                  keeps it until you publish.
                </span>
                <span className="apo-confirm__actions">
                  <button
                    type="button"
                    className="apo-btn apo-btn--danger"
                    onClick={() => {
                      setConfirmKey(null);
                      props.onRemove(row.key);
                    }}
                  >
                    <TrashIcon aria-hidden />
                    Remove it
                  </button>
                  <button type="button" className="apo-btn" onClick={() => setConfirmKey(null)}>
                    Keep it
                  </button>
                </span>
              </li>
            ) : (
              <li
                className="apo-row"
                data-active={row.key === activeKey}
                data-dragging={row.key === dragKey}
                data-busy={row.key === busyKey}
                data-hidden={row.hidden ? 'true' : undefined}
                draggable={canEdit}
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', row.headline || row.name);
                  setDragKey(row.key);
                }}
                onDragEnd={endDrag}
                onDragOver={overRow(i)}
                onDrop={drop}
              >
                {canEdit && (
                  <button
                    type="button"
                    className="apo-handle"
                    aria-label={`Move ${row.headline || row.name}: drag, or use the up and down arrow keys`}
                    title="Drag to move, or use the arrow keys"
                    onKeyDown={handleKeys(row.key)}
                  >
                    <DragHandleIcon aria-hidden />
                  </button>
                )}
                <button
                  type="button"
                  className="apo-open"
                  onClick={() => props.onOpen(row.key)}
                  aria-current={row.key === activeKey ? 'true' : undefined}
                  title="Show it in the preview and change it"
                >
                  <SectionThumb type={row.type} className="apo-thumb" />
                  <span className="apo-words">
                    <span className={row.headline ? 'apo-name' : 'apo-name apo-name--empty'}>
                      {row.headline || 'No heading yet'}
                    </span>
                    <span className="apo-kind">
                      {row.hidden && <span className="apo-tag">{HIDDEN_TAG}</span>}
                      {row.name}, {row.index + 1} of {total}
                    </span>
                  </span>
                </button>
                <span className="apo-more">
                  <MenuButton
                    id={`outline-${row.key}`}
                    button={
                      <Button
                        mode="bleed"
                        padding={2}
                        icon={EllipsisHorizontalIcon}
                        aria-label={`More for ${row.headline || row.name}`}
                        data-tour="preview-more"
                        title="Move, copy, hide or remove"
                      />
                    }
                    menu={
                      <Menu>
                        <MenuItem
                          icon={EditIcon}
                          text="Change it"
                          onClick={() => props.onOpen(row.key)}
                        />
                        <MenuDivider />
                        <MenuItem
                          icon={ArrowUpIcon}
                          text="Move up"
                          disabled={!canEdit || i === 0}
                          onClick={() => props.onMoveBy(row.key, -1)}
                        />
                        <MenuItem
                          icon={ArrowDownIcon}
                          text="Move down"
                          disabled={!canEdit || i === total - 1}
                          onClick={() => props.onMoveBy(row.key, 1)}
                        />
                        <MenuItem
                          icon={CopyIcon}
                          text="Duplicate"
                          disabled={!canEdit}
                          onClick={() => props.onDuplicate(row.key)}
                        />
                        <MenuItem
                          icon={row.hidden ? EyeOpenIcon : EyeClosedIcon}
                          text={hideActionLabel(row.hidden === true)}
                          disabled={!canEdit}
                          onClick={() => props.onSetHidden?.(row.key, row.hidden !== true)}
                        />
                        <MenuItem
                          icon={AddIcon}
                          text="Add a section below"
                          disabled={!canEdit}
                          onClick={() => props.onAddAt(i + 1)}
                        />
                        <MenuDivider />
                        <MenuItem
                          icon={TrashIcon}
                          text="Remove"
                          tone="critical"
                          disabled={!canEdit}
                          onClick={() => setConfirmKey(row.key)}
                        />
                      </Menu>
                    }
                    popover={{ portal: true, placement: 'bottom-end' }}
                  />
                </span>
              </li>
            )}
          </Fragment>
        ))}
        {total > 0 && (
          <Gap
            slot={total}
            total={total}
            canEdit={false}
            drop={showDrop(total)}
            onAdd={() => props.onAddAt(total)}
            onDragOver={overGap(total)}
            onDrop={drop}
          />
        )}
      </ol>
      {canEdit && (
        <button type="button" className="apo-end" onClick={() => props.onAddAt(total)}>
          <AddIcon aria-hidden />
          {total === 0 ? 'Add the first section' : 'Add a section'}
        </button>
      )}
    </div>
  );
}

// -----------------------------------------------------------------------------
// The connected outline: reads the page's draft, writes patches to it.
// -----------------------------------------------------------------------------

export interface PageOutlineProps {
  /** The page's published id (no `drafts.`). */
  docId: string;
  docType: string;
  /** Its sections list field (SECTION_HOST_TYPES). */
  field: string;
  pageLabel: string;
}

export function PageOutline({ docId, docType, field, pageLabel }: PageOutlineProps) {
  const editState = useEditState(docId, docType, 'default');
  const ops = useDocumentOperation(docId, docType);
  const schema = useSchema();
  const resolveInitialValue = useResolveInitialValueForType();
  const client = useClient(API);
  const router = useRouter();
  const params = usePresentationParams(false);
  const toast = useToast();
  const [slot, setSlot] = useState<number | null>(null);

  const doc = (editState.draft ?? editState.published) as Record<string, unknown> | null;
  const sections = useMemo(
    () => (Array.isArray(doc?.[field]) ? (doc?.[field] as OutlineSection[]) : []),
    [doc, field],
  );

  // The list's own schema: which kinds of section it takes, the menu's groups.
  const arrayType = useMemo(() => {
    const docSchema = schema.get(docType) as ObjectSchemaType | undefined;
    return docSchema?.fields?.find((f) => f.name === field)?.type as ArraySchemaType | undefined;
  }, [schema, docType, field]);
  const memberTypes = useMemo(
    () => ((arrayType?.of ?? []) as ObjectSchemaType[]).filter((t) => t.name),
    [arrayType],
  );
  const titleOf = useCallback(
    (type: string) => memberTypes.find((t) => t.name === type)?.title,
    [memberTypes],
  );

  const rows = useMemo(
    () =>
      outlineRows(
        sections,
        (type) => describeSection(type, titleOf(type)).name,
        (s) =>
          sectionHeadline(s, 70) ||
          markerName(
            s,
            memberTypes.find((t) => t.name === s._type),
          ),
      ),
    [sections, titleOf, memberTypes],
  );

  const patchDisabled = Boolean((ops.patch as { disabled?: unknown }).disabled);
  const canEdit = editState.ready && !patchDisabled;
  const activeKey = activeSectionKey(params?.path, field);

  const write = useCallback(
    (patches: OutlinePatch[] | null) => {
      if (!patches || patches.length === 0) return false;
      (ops.patch.execute as (p: unknown[]) => void)(patches);
      return true;
    },
    [ops.patch],
  );

  // Open a section: Presentation's own path param. The content panel opens it in
  // the wide section editor and the preview scrolls to it, exactly as a click on
  // the section in the preview does.
  const open = useCallback(
    (key: string) => {
      const state = (router.state ?? {}) as Record<string, unknown>;
      router.navigate({
        ...state,
        type: docType,
        id: docId,
        path: itemPath(field, key),
        _searchParams: state._searchParams,
      } as Parameters<typeof router.navigate>[0]);
    },
    [router, docType, docId, field],
  );

  const failed = useCallback(
    (err: unknown) => {
      console.error('[outline] change failed', err);
      toast.push({ status: 'error', title: 'That did not work. Please try again.' });
    },
    [toast],
  );

  const moveTo = useCallback(
    (key: string, to: number) => {
      try {
        write(moveToSlot(field, sections, key, to));
      } catch (err) {
        failed(err);
      }
    },
    [write, field, sections, failed],
  );
  const shift = useCallback(
    (key: string, delta: -1 | 1) => {
      try {
        write(moveBy(field, sections, key, delta));
      } catch (err) {
        failed(err);
      }
    },
    [write, field, sections, failed],
  );
  const max = useMemo(() => listMax(arrayType), [arrayType]);
  const room = max === undefined ? Infinity : Math.max(0, max - sections.length);
  const duplicate = useCallback(
    (key: string) => {
      if (room === 0 && max !== undefined) {
        toast.push({ status: 'info', title: fullNote(max) });
        return;
      }
      try {
        const result = duplicateSection(field, sections, key);
        if (result && write(result.patches)) {
          toast.push({
            status: 'success',
            title: 'Copied',
            description: 'The copy is just below the original.',
            duration: 5000,
          });
        }
      } catch (err) {
        failed(err);
      }
    },
    [write, field, sections, room, max, toast, failed],
  );
  const remove = useCallback(
    (key: string) => {
      try {
        write(removeSection(field, key));
      } catch (err) {
        failed(err);
      }
    },
    [write, field, failed],
  );

  const setHidden = useCallback(
    (key: string, hidden: boolean) => {
      try {
        write(setSectionHidden(field, key, hidden));
      } catch (err) {
        failed(err);
      }
    },
    [write, field, failed],
  );

  // ---- the Add a section dialog (the page form's, fed from the schema here) ----
  const present = useMemo(() => sections.map((s) => s._type ?? ''), [sections]);
  const slug = (doc?.slug as { current?: string } | undefined)?.current;
  // The same limits as the page form's list.
  const allowed = useMemo(
    () =>
      offeredSections(
        memberTypes.map((t) => t.name),
        { type: docType, id: docId, slug, list: field, present },
        ui().sections?.allow,
      ),
    [memberTypes, docType, docId, slug, field, present],
  );
  const addAt = (at: number) => {
    if (room > 0) setSlot(at);
    else if (max !== undefined) toast.push({ status: 'info', title: fullNote(max) });
  };
  const types = useMemo<PickerType[]>(
    () =>
      memberTypes
        .filter((t) => t.name !== 'syncedSection' && allowed.includes(t.name))
        .map((t) => {
          const Icon = t.icon as React.ComponentType | undefined;
          return {
            name: t.name,
            title: t.title,
            icon: typeof Icon === 'function' ? <Icon /> : undefined,
          };
        }),
    [memberTypes, allowed],
  );
  const groups = useMemo<PickerGroup[]>(
    () =>
      (arrayType?.options?.insertMenu?.groups ?? []).map((g) => ({
        name: g.name,
        title: g.title ?? g.name,
        of: g.of ?? [],
      })),
    [arrayType],
  );
  const title = typeof doc?.title === 'string' ? doc.title : undefined;
  const suggestions = useMemo(
    () => suggestSections({ docType, slug, title, present, allowed }),
    [docType, slug, title, present, allowed],
  );
  const names = useMemo(() => rows.map((r) => r.headline || r.name), [rows]);
  const loadSaved = useCallback(() => client.fetch<PatternDoc[]>(SAVED_QUERY), [client]);

  const put = useCallback(
    (items: OutlineSection[], openKey?: string) => {
      if (slot === null) return;
      const at = slot;
      setSlot(null);
      try {
        if (write(insertAtSlot(field, sections, at, items)) && openKey) open(openKey);
      } catch (err) {
        failed(err);
      }
    },
    [slot, write, field, sections, open, failed],
  );

  const addType = useCallback(
    async (type: string) => {
      const memberType = memberTypes.find((t) => t.name === type);
      let initial: Record<string, unknown> = {};
      try {
        // The same starting content Sanity's own menu gives a new section.
        const resolved = memberType ? await resolveInitialValue(memberType, {}) : undefined;
        if (resolved && typeof resolved === 'object') initial = resolved as Record<string, unknown>;
      } catch (err) {
        console.warn('[outline] no starting content for', type, err);
      }
      const key = randomKey();
      const item = { ...freshKeys({ ...initial, _type: type }), _key: key } as OutlineSection;
      put([item], key);
    },
    [memberTypes, resolveInitialValue, put],
  );

  return (
    <>
      <OutlineView
        pageLabel={pageLabel}
        rows={rows}
        activeKey={activeKey}
        canEdit={canEdit}
        onOpen={open}
        onMoveTo={moveTo}
        onMoveBy={shift}
        onDuplicate={duplicate}
        onRemove={remove}
        onSetHidden={memberTypes.some(hasHiddenField) ? setHidden : undefined}
        onAddAt={addAt}
      />
      {slot !== null && (
        <AddSectionDialog
          types={types}
          groups={groups}
          suggestions={suggestions}
          where={slotLabel(names, slot)}
          allowed={allowed}
          acceptsSynced={memberTypes.some((t) => t.name === 'syncedSection')}
          room={room}
          loadSaved={loadSaved}
          onAddType={(type) => void addType(type)}
          onAddCopy={(p: Pattern) => put(patternCopies(p) as OutlineSection[])}
          onAddSynced={(p: Pattern) => put([syncedBlockFor(p) as OutlineSection])}
          onClose={() => setSlot(null)}
        />
      )}
    </>
  );
}
