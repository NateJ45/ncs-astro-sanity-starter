// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Two-column document editor
// =============================================================================
// On a wide editor pane, a document opens the way shop and course admin
// editors do: the writing on the left, a stack of
// small setting cards on the right (Status, Web address, Image, Organize,
// Google). Below about 1000px of pane, or on a field group tab where the split
// makes no sense, the form is exactly Sanity's own single column.
//
// How it works, and why it is safe:
// - Registered as a form input for the document root only (id "root", empty
//   path); every other input falls straight through to renderDefault.
// - Sanity has already filtered props.members by the selected group tab and by
//   each field's `hidden` rule. We only decide WHERE each member is drawn:
//   the left column is Sanity's own ObjectInput (renderDefault with the left
//   members, so the group tabs and unknown-field warning stay), and each card
//   draws its members with ObjectInputMembers, Sanity's own member renderer.
//   No field, value or patch passes through this file.
// - Sanity caps the form at about 640px (its FormContainer). While two columns
//   are showing we lift that cap on the nearest capped ancestor, and put it
//   back the moment we go narrow or the editor closes.
// The per-type mapping: ./layout.ts. The rule: src/lib/editor-layout.ts.
// Docs: docs/agent/studio-interface.md.
// =============================================================================

import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  getPublishedId,
  isObjectInputProps,
  type InputProps,
  type ObjectInputProps,
  type ObjectMember,
} from 'sanity';
import { ObjectInputMembers, useEditState } from '../internals';
import { LaunchIcon } from '@sanity/icons/Launch';
import {
  CARD_TITLES,
  isWideEnough,
  planEditorLayout,
  type EditorCard,
} from '../../../lib/editor-layout';
import { editorOn } from '../../../lib/studio-interface';
import { docStatus } from '../../../lib/studio-status';
import { StatusPill } from '../ui/status';
import { SITE_URL_FOR_PREVIEW } from '../../urls';
import { EditorHeader } from './EditorHeader';
import { FocusBar } from './FocusBar';
import { fieldNamesOf, layoutFor, livePathFor, type TypeEditorLayout } from './layout';

/** The widest the form grows to while two columns show. */
const WIDE_MAX = 1320;

/** The name a member is placed by: a field's name, a fieldset's name, an error's field. */
function memberName(member: ObjectMember): string {
  switch (member.kind) {
    case 'field':
      return member.name;
    case 'fieldSet':
      return member.fieldSet.name;
    case 'error':
      return member.fieldName;
    default:
      return member.key;
  }
}

/** The form input for every document; only the document root changes. */
export function EditorLayoutInput(props: InputProps) {
  if (!editorOn() || !isObjectInputProps(props) || props.id !== 'root' || props.path.length > 0) {
    return props.renderDefault(props);
  }
  const layout = layoutFor(props.schemaType.name, fieldNamesOf(props.schemaType));
  // Every document in Content gets the focused editor's top bar (FocusBar.tsx): the way
  // back, the status and a solid Publish. Types with side cards then get the two columns.
  return (
    <>
      <FocusBar schemaType={props.schemaType.name} layout={layout} />
      {layout ? (
        <TwoColumnEditor input={props} layout={layout} />
      ) : (
        <>
          <KeepFormWidth />
          {/* The same white sheet as the two-column editor's left side (.aed-panel, shell.css.ts). */}
          <div className="aed-panel aed-panel--main">{props.renderDefault(props)}</div>
        </>
      )}
    </>
  );
}

/**
 * A document type with no two-column layout still keeps one steady width: Sanity's form container
 * is shrink-to-fit in focus mode, so a tab with little in it would otherwise narrow the whole
 * form. Its 640px cap stays; it just always fills the pane up to that.
 */
function KeepFormWidth() {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const apply = () => {
      const capped = findCappedAncestor(ref.current);
      if (capped && capped.style.width !== '100%') capped.style.width = '100%';
    };
    apply();
    const id = window.setInterval(apply, 1000);
    return () => window.clearInterval(id);
  }, []);
  return <span ref={ref} hidden />;
}

/** Marks the container whose cap we lifted, so a later look still finds it. */
const LIFTED = 'data-si-wide-form';

/** Walk up from the form to Sanity's width-capped FormContainer (a div with a px max-width). */
function findCappedAncestor(from: HTMLElement | null): HTMLElement | null {
  let el = from?.parentElement ?? null;
  for (let i = 0; el && i < 40; i++, el = el.parentElement) {
    if (el.hasAttribute(LIFTED)) return el;
    const max = getComputedStyle(el).maxWidth;
    if (max.endsWith('px') && parseFloat(max) < WIDE_MAX) return el;
  }
  return null;
}

/**
 * Track the editor pane's width (the capped container's parent), not the window's.
 * The container is looked up again on every measure, because Sanity can swap the
 * pane around a mounted form (focus mode, a document finishing loading).
 */
function usePaneWidth(ref: React.RefObject<HTMLDivElement | null>) {
  const [state, setState] = useState<{ width: number; capped: HTMLElement | null }>({
    width: 0,
    capped: null,
  });
  useLayoutEffect(() => {
    if (typeof ResizeObserver === 'undefined') return;
    let observed: HTMLElement | null = null;
    const ro = new ResizeObserver(() => measure());
    function measure() {
      const capped = findCappedAncestor(ref.current);
      const pane = capped?.parentElement ?? null;
      if (pane !== observed) {
        if (observed) ro.unobserve(observed);
        if (pane) ro.observe(pane);
        observed = pane;
      }
      const width = pane?.clientWidth ?? 0;
      setState((prev) =>
        prev.width === width && prev.capped === capped ? prev : { width, capped },
      );
    }
    measure();
    // The form's own box changes when the document loads or a tab is picked.
    if (ref.current) ro.observe(ref.current);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [ref]);
  return state;
}

function TwoColumnEditor({ input, layout }: { input: ObjectInputProps; layout: TypeEditorLayout }) {
  const ref = useRef<HTMLDivElement>(null);
  const { width, capped } = usePaneWidth(ref);
  const { members } = input;

  const plan = useMemo(
    () => planEditorLayout(members.map(memberName), layout.cards),
    [members, layout.cards],
  );
  // The shell is as wide as the pane allows on EVERY tab: a tab with one small field (the
  // page's Publishing tab) used to shrink the whole form to a few hundred pixels and lose the
  // rail. `wide` is only whether the rail has cards to show right now.
  const roomy = isWideEnough(width);
  const wide = plan.twoColumn && roomy;

  // Lift Sanity's ~640px form cap, and give the container the pane's width, while there is room.
  useLayoutEffect(() => {
    if (!capped || !roomy) return;
    capped.style.maxWidth = `${WIDE_MAX}px`;
    capped.style.width = '100%';
    capped.setAttribute(LIFTED, '');
    return () => {
      capped.style.maxWidth = '';
      capped.style.width = '';
      capped.removeAttribute(LIFTED);
    };
  }, [capped, roomy]);

  const byName = useMemo(() => {
    const map = new Map<string, ObjectMember>();
    members.forEach((m) => map.set(memberName(m), m));
    return map;
  }, [members]);
  const mainSet = useMemo(() => new Set(plan.main), [plan.main]);

  // The left column keeps the same place in the tree in both modes, so going
  // wide or narrow does not rebuild the writing fields (or lose the cursor).
  const mainMembers = wide ? members.filter((m) => mainSet.has(memberName(m))) : members;
  const renderMembers = (names: string[]) => (
    <ObjectInputMembers
      members={names.map((n) => byName.get(n)).filter((m): m is ObjectMember => Boolean(m))}
      renderAnnotation={input.renderAnnotation}
      renderBlock={input.renderBlock}
      renderInlineBlock={input.renderInlineBlock}
      renderInput={input.renderInput}
      renderField={input.renderField}
      renderItem={input.renderItem}
      renderPreview={input.renderPreview}
    />
  );

  const value = input.value as { _updatedAt?: string } | undefined;

  return (
    <div ref={ref} data-si-editor={wide ? 'wide' : 'single'}>
      <EditorHeader updatedAt={value?._updatedAt} />
      <div
        style={
          roomy
            ? {
                display: 'grid',
                // The rail's space is kept on a tab with no cards, so the column never changes width.
                gridTemplateColumns: 'minmax(0, 1fr) minmax(320px, 380px)',
                gap: 36,
                alignItems: 'start',
              }
            : undefined
        }
      >
        <div className="aed-panel aed-panel--main">
          {input.renderDefault({ ...input, members: mainMembers })}
        </div>
        {wide ? (
          <aside aria-label="Settings" style={{ display: 'grid', gap: 16, minWidth: 0 }}>
            {plan.side.map(({ card, fields }) => (
              <SideCard key={card} card={card}>
                {card === 'status' ? <StatusSummary input={input} layout={layout} /> : null}
                {fields.length > 0 ? renderMembers(fields) : null}
                {card === 'web' ? <LiveAddress input={input} /> : null}
              </SideCard>
            ))}
          </aside>
        ) : null}
      </div>
    </div>
  );
}

function SideCard({ card, children }: { card: EditorCard; children: ReactNode }) {
  return (
    <section
      aria-label={CARD_TITLES[card]}
      className="aed-panel"
      style={{
        padding: '14px 16px 18px',
        display: 'grid',
        gap: 16,
        minWidth: 0,
      }}
    >
      <h2
        style={{
          margin: 0,
          fontFamily: 'var(--si-display)',
          fontWeight: 'var(--si-heading-weight)',
          fontSize: 'calc(17px * var(--si-scale, 1))',
          lineHeight: 1.2,
          color: 'var(--si-ink)',
        }}
      >
        {CARD_TITLES[card]}
      </h2>
      {children}
    </section>
  );
}

const muted = {
  margin: 0,
  fontSize: 'calc(13px * var(--si-scale, 1))',
  lineHeight: 1.45,
  color: 'var(--card-muted-fg-color)',
};

function formatWhen(iso: string | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function StatusSummary({ input, layout }: { input: ObjectInputProps; layout: TypeEditorLayout }) {
  const value = (input.value ?? {}) as Record<string, unknown> & { _id?: string };
  const id = value._id ? getPublishedId(value._id) : '';
  const edit = useEditState(id, input.schemaType.name, 'low');
  const draft = edit.draft as Record<string, unknown> | null;
  const published = edit.published as Record<string, unknown> | null;
  const pick = (field?: string) =>
    field ? ((draft?.[field] ?? published?.[field]) as string | null | undefined) : undefined;
  const state = docStatus({
    published: Boolean(published),
    draft: Boolean(draft),
    publishAt: pick(layout.publishAtField),
    endsAt: pick(layout.endsAtField),
    archivedPublished: published?.archived === true,
    archivedDraft: draft?.archived === true,
  });
  const publishAt = pick(layout.publishAtField) ?? null;
  const when = formatWhen(
    (draft?._updatedAt as string | undefined) ?? (published?._updatedAt as string | undefined),
  );
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 10px' }}>
      <StatusPill state={state} scheduledAt={publishAt} />
      <p style={muted}>{when ? `Last changed ${when}` : 'Not saved yet'}</p>
      {state === 'scheduled' ? (
        <p style={{ ...muted, flexBasis: '100%' }}>
          It goes live by itself within a few hours after that, now and then up to a day. The
          Publish button still publishes it now.
        </p>
      ) : null}
    </div>
  );
}

function LiveAddress({ input }: { input: ObjectInputProps }) {
  const value = input.value as { slug?: { current?: string } } | undefined;
  const path = livePathFor(input.schemaType.name, value);
  const id = (input.value as { _id?: string } | undefined)?._id ?? '';
  const edit = useEditState(id ? getPublishedId(id) : '', input.schemaType.name, 'low');
  // A type with no page of its own (a category, a term) never gets an address to show.
  if (!path && !livePathFor(input.schemaType.name, { slug: { current: 'x' } })) return null;
  if (!path)
    return <p style={muted}>The address appears here once the web address is filled in.</p>;
  const url = `${SITE_URL_FOR_PREVIEW}${path}`;
  const shown = url.replace(/^https?:\/\//, '');
  if (!edit.published) {
    return (
      <p style={{ ...muted, overflowWrap: 'anywhere' }}>Once published it will be at {shown}</p>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        fontSize: 'calc(13.5px * var(--si-scale, 1))',
        fontWeight: 600,
        color: 'var(--si-link)',
        overflowWrap: 'anywhere',
      }}
    >
      <span>{shown}</span>
      <LaunchIcon aria-hidden style={{ flex: 'none', fontSize: 18 }} />
      <span
        style={{
          position: 'absolute',
          width: 1,
          height: 1,
          overflow: 'hidden',
          clip: 'rect(0 0 0 0)',
        }}
      >
        (opens in a new tab)
      </span>
    </a>
  );
}
