// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care.
//
// The "Ready to publish" plugin: one inspector button and one badge on every type with something
// worth a last look (a web address, a notice with dates). Register it before the kit, so "Ready
// to publish" sits first and the kit's "Before you publish" follows it. Which types, and what
// each list says: `ready` in studioInterface.config.ts. Docs: docs/agent/studio-interface.md.

import { definePlugin } from 'sanity';
import { interfaceOn } from '../../../lib/studio-interface';
import { readyBadge, readyInspector } from './ReadyPanel';
import { readyRulesFor } from './rules';

export const readyToPublish = definePlugin({
  name: 'ncs-studio-ready-to-publish',
  document: {
    inspectors: (prev, { documentType, schema }) =>
      interfaceOn() && readyRulesFor(schema, documentType).length
        ? [...prev, readyInspector]
        : prev,
    badges: (prev, { schemaType, schema }) =>
      interfaceOn() && readyRulesFor(schema, schemaType).length ? [...prev, readyBadge] : prev,
  },
});
