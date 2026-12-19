// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care.
// Every name the interface takes from Sanity's private entries, in one place. The import path says
// it: these can move or change in any Sanity release, with no warning. When an upgrade breaks one,
// `npm run check` names it here and nowhere else. If it cannot be mended at once, set
// `editor.enabled: false` in src/sanity/studioInterface.config.ts and ship the upgrade.
export {
  ObjectInputMembers,
  useColorSchemeInternalValue,
  useColorSchemeSetValue,
  useDocumentOperation,
  useEditState,
  useEvents,
  useFormCallbacks,
  useResolveInitialValueForType,
  useUser,
  useValidationStatus,
} from 'sanity/_dangerously_use_private_internals_that_do_not_follow_semver/lazy';
export {
  createStructureBuilder,
  useDocumentPane,
  useDocumentTitle,
} from 'sanity/_dangerously_use_private_internals_that_do_not_follow_semver/structure';
