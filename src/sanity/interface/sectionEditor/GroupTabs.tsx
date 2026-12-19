// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care.
// =============================================================================
// GroupTabs - a form's field-group tabs as one calm segmented bar
// =============================================================================
// Sanity draws a form's field groups as icon chips that wrap onto two lines,
// and a red dot on a tab never says what is wrong. This bar replaces them, on
// a page's own form and on every section editor:
//
//   - one line of plain words, scrolling sideways on a phone instead of wrapping;
//   - a tab with problems shows how many ("Words 2"), red for something to fix,
//     amber for a suggestion, and choosing it jumps to the first one;
//   - "All fields" moves to the end, where it reads as the everything-at-once view.
//
// Only presentation: choosing a tab calls Sanity's own onFieldGroupSelect, the
// same thing its chips call. Sanity's chips stay in the page, hidden by CSS
// (sectionEditor.css.ts), so nothing else about the form changes.
// =============================================================================

import { useCallback, useMemo, useRef, type KeyboardEvent } from 'react';
import { useFormValue, type FormFieldGroup, type ObjectInputProps, type Path } from 'sanity';
import { useValidationStatus } from '../internals';
import { problemsByGroup, type GroupProblems, type MarkerLike } from '../../../lib/section-editor';

const ALL = 'all-fields';

/** The tabs in the order shown: the form's own order, with "All fields" last. */
function orderTabs(groups: readonly FormFieldGroup[]): FormFieldGroup[] {
  const visible = groups.filter((g) => !g.disabled);
  return [...visible.filter((g) => g.name !== ALL), ...visible.filter((g) => g.name === ALL)];
}

function problemWords(p: GroupProblems | undefined): string {
  if (!p || (p.errors === 0 && p.warnings === 0)) return '';
  const parts = [];
  if (p.errors) parts.push(`${p.errors} to fix`);
  if (p.warnings) parts.push(`${p.warnings} to check`);
  return parts.join(', ');
}

/** True when this form shows field groups worth a bar. */
export function hasGroupTabs(props: ObjectInputProps): boolean {
  return orderTabs(props.groups).length > 1;
}

export function GroupTabs({ input }: { input: ObjectInputProps }) {
  const { groups, onFieldGroupSelect, onPathFocus, path, id } = input;
  const tabs = useMemo(() => orderTabs(groups), [groups]);
  const docId = useFormValue(['_id']) as string | undefined;
  const docType = useFormValue(['_type']) as string | undefined;
  const { validation } = useValidationStatus(docId ?? '', docType ?? '', true);

  // "All fields" holds every field, whatever its own list says.
  const problems = useMemo(() => {
    const groupsOf = (field: string) =>
      groups
        .filter((g) => g.name === ALL || g.fields.some((f) => f.name === field))
        .map((g) => g.name);
    return problemsByGroup(validation as unknown as MarkerLike[], path, groupsOf);
  }, [validation, groups, path]);

  const listRef = useRef<HTMLDivElement>(null);

  const choose = useCallback(
    (name: string) => {
      onFieldGroupSelect(name);
      const first = problems[name]?.first;
      if (first) {
        // Let the tab's fields render before focusing the first problem in them.
        const rel = first.slice(path.length) as Path;
        window.setTimeout(() => onPathFocus(rel), 60);
      }
    },
    [onFieldGroupSelect, onPathFocus, problems, path],
  );

  // Arrow keys move between tabs, the way a tab list does.
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = (index + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    const btn = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next];
    btn?.focus();
  };

  if (tabs.length < 2) return null;
  return (
    <div className="ase-tabs" data-ase-tabs="">
      <div
        ref={listRef}
        className="ase-tabs__list"
        data-tour="section-tabs"
        role="tablist"
        aria-label="Parts of this form"
        aria-orientation="horizontal"
      >
        {tabs.map((g, i) => {
          const p = problems[g.name];
          const count = (p?.errors ?? 0) + (p?.warnings ?? 0);
          const words = problemWords(p);
          const title = g.title ?? g.name;
          return (
            <button
              key={g.name}
              type="button"
              role="tab"
              id={`${id}-tab-${g.name}`}
              aria-selected={g.selected ? 'true' : 'false'}
              tabIndex={g.selected ? 0 : -1}
              className="ase-tab"
              data-selected={g.selected ? '' : undefined}
              title={words ? `${title}: ${words}. Choose it to go to the first one.` : undefined}
              onClick={() => choose(g.name)}
              onKeyDown={(e) => onKeyDown(e, i)}
            >
              <span>{title}</span>
              {count > 0 && (
                <span
                  className="ase-tab__count"
                  data-tone={p?.errors ? 'error' : 'warning'}
                  aria-label={words}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
