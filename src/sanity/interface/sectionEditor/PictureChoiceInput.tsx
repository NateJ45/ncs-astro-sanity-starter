// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care.
// =============================================================================
// PictureChoiceInput - a section's visual choices as small picture cards
// =============================================================================
// "Style: Standard / Photo behind the words" with a paragraph explaining
// what each looks like is hard to judge in words. This input draws each option
// as a card: a tiny wireframe of the section (choicePictures.tsx), the option's
// name, and the part of its title in brackets as a quiet second line.
//
// It reads the field's own option list and writes exactly the value the radio
// wrote (a string, or a number for "How many across"), so nothing about the
// stored data changes. Under the cards are real radio buttons, visually hidden,
// so arrow keys, Tab and screen readers work the way a radio group does.
//
// Used through makePictureChoiceInput(key) by the schema pass in ./index.ts, for
// the fields in PICTURE_CHOICE_FIELDS (src/lib/section-editor.ts). None of them
// is a colour (rule 9).
// =============================================================================

import { useCallback, type ComponentType } from 'react';
import { set, type NumberInputProps, type StringInputProps } from 'sanity';
import { drawingsFor } from './choicePictures';

type ListItem = { title?: string; value?: string | number } | string | number;

/** "Narrow (easier reading)" -> name "Narrow", hint "Easier reading". */
function splitTitle(title: string): { name: string; hint?: string } {
  const m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(title);
  if (!m || !m[1]) return { name: title };
  const hint = m[2].charAt(0).toUpperCase() + m[2].slice(1);
  return { name: m[1], hint };
}

function normalize(item: ListItem): { title: string; value: string | number } | null {
  if (typeof item === 'string' || typeof item === 'number')
    return { title: String(item), value: item };
  if (item && item.value !== undefined)
    return { title: item.title ?? String(item.value), value: item.value };
  return null;
}

type Props = StringInputProps | NumberInputProps;

export function makePictureChoiceInput(key: string): ComponentType<Props> {
  const drawings = drawingsFor(key);
  function PictureChoiceInput(props: Props) {
    const { value, onChange, schemaType, readOnly, id, elementProps } = props;
    const list = ((schemaType.options?.list ?? []) as ListItem[])
      .map(normalize)
      .filter((o): o is { title: string; value: string | number } => o !== null);
    // An untouched field renders its starting value, so show that one as chosen.
    const initial =
      typeof schemaType.initialValue === 'function' ? undefined : schemaType.initialValue;
    const current = value ?? (initial as string | number | undefined);

    const choose = useCallback((next: string | number) => onChange(set(next)), [onChange]);

    return (
      <div
        className="ase-choices"
        role="radiogroup"
        aria-label={schemaType.title ?? 'Choose one'}
        aria-describedby={elementProps['aria-describedby']}
        data-count={list.length}
      >
        {list.map((option) => {
          const optionId = `${id}-${String(option.value)}`;
          const selected = current !== undefined && String(current) === String(option.value);
          const draw = drawings[String(option.value)];
          const { name, hint } = splitTitle(option.title);
          return (
            <label
              key={String(option.value)}
              htmlFor={optionId}
              className="ase-choice"
              data-selected={selected ? '' : undefined}
              data-readonly={readOnly ? '' : undefined}
            >
              <input
                id={optionId}
                className="ase-choice__radio"
                type="radio"
                name={id}
                value={String(option.value)}
                checked={selected}
                disabled={readOnly}
                onChange={() => choose(option.value)}
                // The first card takes the field's focus ref, so "jump to this field" lands here.
                ref={list[0] === option ? (elementProps.ref as never) : undefined}
                onFocus={elementProps.onFocus as never}
                onBlur={elementProps.onBlur as never}
              />
              <span className="ase-choice__pic">{draw ? draw() : null}</span>
              <span className="ase-choice__words">
                <span className="ase-choice__name">{name}</span>
                {hint && <span className="ase-choice__hint">{hint}</span>}
              </span>
              <span className="ase-choice__tick" aria-hidden="true">
                <svg viewBox="0 0 16 16" width="16" height="16">
                  <path
                    d="M4 8.5l2.5 2.5L12 5.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </label>
          );
        })}
      </div>
    );
  }
  PictureChoiceInput.displayName = `PictureChoiceInput(${key})`;
  return PictureChoiceInput;
}
