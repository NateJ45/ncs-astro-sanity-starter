// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// SectionListItem - each row of a page's section list, as a card
// =============================================================================
// Registered for every array row by the plugin in ./index.ts, it changes
// only the rows of a sections list that PageBuilderInput drew (the context says
// which list); every other row in the Studio is Sanity's own, untouched.
//
// What a section row gets:
//   - a "+ Add a section here" line above it, which opens the Add a section
//     dialog for that spot (the first row's line is the top of the page);
//   - a card in place of the small preview: a picture of that kind of section,
//     the section's own heading, its kind and number, and the first problem in
//     words with a dot (amber for a warning, red for an error);
//   - Move up and Move down buttons beside the row, which reorder
//     through the array's own onItemMove, the same patch a drag makes, so
//     drag, duplicate and remove keep working. Up is off on the first row and
//     down on the last. The number on the card is read from the list's live keys,
//     so it is right at once after a remove or a move.
//
// HOW. Sanity's own row (drag handle, the "..." menu with duplicate, copy and
// remove, the presence avatars, opening the editor on click) is kept by calling
// renderDefault; only the preview inside it is swapped, through the row's
// inputProps.renderPreview. So moving, duplicating and removing a section work
// exactly as before.
// =============================================================================

import { useContext, useState, type ReactNode } from 'react';
import type { ItemProps, ObjectItemProps, RenderPreviewCallbackProps } from 'sanity';
import { AddIcon } from '@sanity/icons/Add';
import { ArrowDownIcon } from '@sanity/icons/ArrowDown';
import { ArrowUpIcon } from '@sanity/icons/ArrowUp';
import { BlockElementIcon } from '@sanity/icons/BlockElement';
import { EyeClosedIcon } from '@sanity/icons/EyeClosed';
import { EyeOpenIcon } from '@sanity/icons/EyeOpen';
import { HIDDEN_TAG, hasHiddenField, hideActionLabel, isHidden } from '../../../lib/section-hidden';
import {
  describeSection,
  moveEvent,
  moveState,
  rowPosition,
  markerName,
  sectionHeadline,
  sectionThumbnailPath,
} from '../../../lib/section-picker';
import { SectionListContext, samePath } from './context';
import { useSectionPickerStyles } from './picker.css';

/** The thumbnail, or the type's icon on a tinted tile when there is no picture. */
export function SectionThumb({
  type,
  icon,
  className,
}: {
  type: string;
  icon?: ReactNode;
  className: string;
}) {
  const src = sectionThumbnailPath(type);
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span className={`${className} ${className}--icon`} aria-hidden>
        {icon ?? <BlockElementIcon />}
      </span>
    );
  }
  return (
    <span className={className}>
      <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
    </span>
  );
}

function iconOf(schemaType: { icon?: unknown }): ReactNode {
  const Icon = schemaType.icon as React.ComponentType | undefined;
  return typeof Icon === 'function' ? <Icon /> : undefined;
}

export interface Problem {
  level: 'error' | 'warning' | 'info';
  message: string;
}

/**
 * The card drawn inside a row: the picture, the heading (or `title` when the
 * caller draws its own, as a synced section does), "Kind, section 2 of 5", and
 * the first problem in words. Exported for the dev bench too.
 */
export function SectionRowCard(props: {
  type: string;
  name: string;
  headline: string;
  index: number;
  count: number;
  problems: Problem[];
  icon?: ReactNode;
  /** Replaces the picture and the heading (a synced section's own preview). */
  title?: ReactNode;
  /** Hidden from visitors: the row is muted and carries a "Hidden" tag. */
  hidden?: boolean;
}) {
  const { type, name, headline, index, count, problems, icon, title, hidden } = props;
  const first = problems.find((m) => m.level === 'error') ?? problems[0];
  return (
    <div className="slc-row" data-hidden={hidden ? 'true' : undefined}>
      {!title && <SectionThumb type={type} icon={icon} className="slc-thumb" />}
      <div className="slc-text">
        {title ?? (
          <span className={headline ? 'slc-title' : 'slc-title slc-title--empty'}>
            {headline || 'No heading yet'}
          </span>
        )}
        <span className="slc-meta">
          {hidden && <span className="slc-tag">{HIDDEN_TAG}</span>}
          {name}, section {index + 1} of {count}
        </span>
        {first && (
          <span className="slc-warn" data-level={first.level}>
            {first.message}
            {problems.length > 1 ? ` (and ${problems.length - 1} more)` : ''}
          </span>
        )}
      </div>
    </div>
  );
}

/** Move up and Move down, side by side or stacked, for one row. Exported for the dev bench too. */
export function MoveButtons({
  index,
  count,
  onMove,
}: {
  index: number;
  count: number;
  onMove: (direction: 'up' | 'down') => void;
}) {
  const { canMoveUp, canMoveDown } = moveState(index, count);
  return (
    <div className="slc-move" role="group" aria-label="Move this section" data-tour="section-move">
      <button
        type="button"
        disabled={!canMoveUp}
        aria-label="Move up"
        title={canMoveUp ? 'Move up' : 'This is the first section'}
        onClick={() => onMove('up')}
      >
        <ArrowUpIcon aria-hidden />
      </button>
      <button
        type="button"
        disabled={!canMoveDown}
        aria-label="Move down"
        title={canMoveDown ? 'Move down' : 'This is the last section'}
        onClick={() => onMove('down')}
      >
        <ArrowDownIcon aria-hidden />
      </button>
    </div>
  );
}

/**
 * "Hide from visitors" / "Show to visitors" beside a row. One button with the eye as
 * its picture and the words as its name and tooltip. Exported for the dev bench too.
 */
export function HideButton({
  hidden,
  onToggle,
}: {
  hidden: boolean;
  onToggle: (hide: boolean) => void;
}) {
  const label = hideActionLabel(hidden);
  return (
    <div className="slc-hide">
      <button
        type="button"
        aria-label={label}
        aria-pressed={hidden}
        title={label}
        onClick={() => onToggle(!hidden)}
      >
        {hidden ? <EyeOpenIcon aria-hidden /> : <EyeClosedIcon aria-hidden />}
      </button>
    </div>
  );
}

/** The "+ Add a section here" line above a row. Exported for the dev bench too. */
export function AddHereLine({ index, onClick }: { index: number; onClick: () => void }) {
  return (
    <div className="slc-add">
      <button
        type="button"
        onClick={onClick}
        aria-label={
          index === 0 ? 'Add a section at the top' : `Add a section above section ${index + 1}`
        }
      >
        <AddIcon aria-hidden />
        Add a section here
      </button>
    </div>
  );
}

export function SectionListItem(props: ItemProps) {
  const ctx = useContext(SectionListContext);
  useSectionPickerStyles();
  const parent = props.path.slice(0, -1);
  if (!ctx || !samePath(parent, ctx.path) || typeof props.value !== 'object') {
    return props.renderDefault(props);
  }
  const item = props as ObjectItemProps;
  const value = item.value as { _key: string; _type?: string } & Record<string, unknown>;
  // The row's place comes from the list as it is now; props.index can lag a remove or a move.
  const { index, count } = ctx.keys
    ? rowPosition(ctx.keys, value._key, props.index)
    : { index: props.index, count: ctx.count };
  const problems = ctx.problemsFor(value._key) as Problem[];
  const hidden = isHidden(value);
  const canHide = hasHiddenField(item.schemaType);
  const move = (direction: 'up' | 'down') => {
    const event = moveEvent(index, count, direction);
    if (event) ctx.moveItem?.(event);
  };

  const renderPreview = (previewProps: RenderPreviewCallbackProps) => {
    const type = value._type ?? previewProps.schemaType.name;
    return (
      <SectionRowCard
        type={type}
        name={describeSection(type, previewProps.schemaType.title).name}
        headline={sectionHeadline(value) || markerName(value, item.schemaType)}
        index={index}
        count={count}
        problems={problems}
        hidden={hidden}
        icon={iconOf(previewProps.schemaType)}
        // A synced section's words live in the saved section: Sanity's own
        // preview already looks it up, so it draws the name and the icon.
        title={
          type === 'syncedSection'
            ? item.inputProps.renderPreview({ ...previewProps, layout: 'default' })
            : undefined
        }
      />
    );
  };

  return (
    <div className="slc-cell">
      {ctx.canAdd && !ctx.full && <AddHereLine index={index} onClick={() => ctx.openAt(index)} />}
      <div className="slc-item" data-tour="section-row">
        <div className="slc-item__row">
          {props.renderDefault({
            ...item,
            inputProps: { ...item.inputProps, renderPreview },
          } as ItemProps)}
        </div>
        {ctx.canAdd && ctx.moveItem && count > 1 && (
          <MoveButtons index={index} count={count} onMove={move} />
        )}
        {ctx.canAdd && ctx.setHidden && canHide && (
          <HideButton hidden={hidden} onToggle={(hide) => ctx.setHidden?.(value._key, hide)} />
        )}
      </div>
    </div>
  );
}
