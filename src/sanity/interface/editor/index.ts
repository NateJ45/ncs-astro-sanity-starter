// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// The focused, two-column document editor as a plugin. It adds one form input that only
// changes the document root (the top bar, then the side cards worked out in ./layout.ts);
// every other input passes straight through. Off with `editor.enabled: false` in
// studioInterface.config.ts. Docs: docs/agent/studio-interface.md.
import { definePlugin } from 'sanity';
import { EditorLayoutInput } from './EditorLayout';

export const studioEditorLayout = definePlugin({
  name: 'ncs-studio-editor-layout',
  form: { components: { input: EditorLayoutInput } },
});
