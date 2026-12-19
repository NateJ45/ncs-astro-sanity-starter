// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// The section list's card rows and "+ Add a section here" lines as a plugin
// (docs/agent/studio-interface.md). It adds one item component that
// only changes the rows of a sections list drawn by PageBuilderInput; every other array row
// in the Studio passes straight through to Sanity's own. See SectionListItem.tsx.
import { definePlugin } from 'sanity';
import { SectionListItem } from './SectionListItem';

export const studioSectionList = definePlugin({
  name: 'ncs-studio-section-list',
  form: { components: { item: SectionListItem } },
});
