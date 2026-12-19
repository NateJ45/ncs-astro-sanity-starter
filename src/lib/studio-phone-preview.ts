// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// Live preview on a phone: which tapped field, if any, the Studio address names.
// Shell's PhonePreviewOpener switches Live preview to its editor tab when this changes.

/**
 * The tapped document and field in a Live preview address ("type/id/field path"), or null when
 * the address names no field: a different page opened in the preview, or another tool.
 */
export function previewFieldKey(hash: string): string | null {
  const m = /^#?\/presentation\/([^?]*)/.exec(hash);
  if (!m) return null;
  const steps = m[1].split('/').filter(Boolean);
  return steps.length >= 3 ? steps.join('/') : null;
}
