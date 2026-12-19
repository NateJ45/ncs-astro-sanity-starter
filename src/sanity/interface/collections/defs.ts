// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// What a document type's table shows, worked out from the site's own schema
// =============================================================================
// The rules are src/lib/studio-collections.ts (deriveCollection); this file hands them
// the compiled schema and the site's overrides (content.collections in
// src/sanity/studioInterface.config.ts). One answer per type, kept per schema.
// =============================================================================

import type { Schema } from 'sanity';
import { ui } from '../../../lib/studio-interface';
import {
  deriveCollection,
  type CollectionDef,
  type SchemaLite,
} from '../../../lib/studio-collections';
import { pathForDoc } from '../../urls';

/** The parts of a compiled type the rules read. */
interface Compiled {
  name: string;
  title?: string;
  fields?: { name: string; type: Compiled }[];
  to?: Compiled[];
  of?: Compiled[];
  preview?: { select?: Record<string, string> };
}

export function schemaLite(type: unknown): SchemaLite {
  const t = type as Compiled;
  return {
    name: t.name,
    title: t.title,
    preview: t.preview,
    fields: (t.fields ?? []).map((f) => ({
      name: f.name,
      type: f.type?.name ?? '',
      title: f.type?.title,
      to: f.type?.to?.map((x) => ({ type: x.name })),
      of: f.type?.of?.map((x) => ({ type: x.name })),
    })),
  };
}

/** Where a type's documents live on the site ("/journal/"), or null when they have no page. */
function addressPrefix(type: string, lite: SchemaLite): string | null {
  if (!lite.fields?.some((f) => f.name === 'slug')) return null;
  const path = pathForDoc(type, { slug: { current: 'x' } });
  return path && /\/x\/?$/.test(path) ? path.replace(/x\/?$/, '') : null;
}

const cache = new WeakMap<Schema, Map<string, CollectionDef>>();

export function collectionFor(schema: Schema, type: string): CollectionDef | null {
  const known = cache.get(schema) ?? new Map<string, CollectionDef>();
  cache.set(schema, known);
  const hit = known.get(type);
  if (hit) return hit;
  const compiled = schema.get(type);
  if (!compiled) return null;
  const lite = schemaLite(compiled);
  const isPrivate = type === 'privatePage';
  const def = deriveCollection(
    lite,
    { ...(isPrivate ? { privateIds: true } : {}), ...ui().content?.collections?.[type] },
    isPrivate ? null : addressPrefix(type, lite),
  );
  known.set(type, def);
  return def;
}
