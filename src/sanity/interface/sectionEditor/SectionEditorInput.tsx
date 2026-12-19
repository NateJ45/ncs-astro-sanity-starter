// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care.
// =============================================================================
// SectionEditorInput - the form input that dresses the section editor
// =============================================================================
// Registered once for every input (./index.ts). It only acts on two kinds of
// form and falls straight through to Sanity's own input for everything else:
//
//   - a page-builder SECTION opened from its list: the header (SectionHeader)
//     above the fields, then the Words / Pictures / Look / More tab bar;
//   - a DOCUMENT's own form, when it has field groups: the same tab bar in
//     place of Sanity's chips.
//
// The fields themselves are Sanity's own ObjectInput (renderDefault), so every
// field, value and patch is untouched. The wrapper marks itself with
// data-ase-form so the stylesheet can hide Sanity's own group chips for this
// form only (not for a nested object further down).
// =============================================================================

import { isObjectInputProps, type InputProps } from 'sanity';
import { GroupTabs, hasGroupTabs } from './GroupTabs';
import { SectionHeader } from './SectionHeader';

const isKeyed = (seg: unknown) =>
  typeof seg === 'object' && seg !== null && typeof (seg as { _key?: unknown })._key === 'string';

/** Filled by withSectionEditor(): the section types it dressed. */
export const SECTION_TYPE_NAMES = new Set<string>();

export function SectionEditorInput(props: InputProps) {
  if (!isObjectInputProps(props)) return props.renderDefault(props);
  const isRoot = props.path.length === 0;
  const isSection =
    SECTION_TYPE_NAMES.has(props.schemaType.name) && isKeyed(props.path[props.path.length - 1]);
  if (!isRoot && !isSection) return props.renderDefault(props);
  const tabs = hasGroupTabs(props);
  if (!isSection && !tabs) return props.renderDefault(props);

  return (
    <div
      className="ase-form"
      data-ase-form={isSection ? 'section' : 'document'}
      data-ase-tabs-own={tabs ? '' : undefined}
    >
      {isSection ? (
        // The header and the tab bar stay in view while the fields scroll (sectionEditor.css.ts, part 4).
        <div className="ase-sticky">
          <SectionHeader input={props} />
          {tabs && <GroupTabs input={props} />}
        </div>
      ) : (
        tabs && <GroupTabs input={props} />
      )}
      {props.renderDefault(props)}
    </div>
  );
}
