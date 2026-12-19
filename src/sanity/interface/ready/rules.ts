// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care.
// The "Ready to publish" list for one document type: the site's own (`ready.rules`), else the one
// worked out from the type's fields (src/lib/studio-ready.ts). Empty means no list at all.
import { deriveReadyRules, type ReadyRule } from '../../../lib/studio-ready';
import { ui } from '../../../lib/studio-interface';
import { fieldNamesOf } from '../editor/layout';

interface SchemaLike {
  get: (name: string) => unknown;
}
const cache = new WeakMap<object, Map<string, ReadyRule[]>>();

export function readyRulesFor(schema: SchemaLike, type: string): ReadyRule[] {
  let byType = cache.get(schema);
  if (!byType) cache.set(schema, (byType = new Map()));
  const hit = byType.get(type);
  if (hit) return hit;
  const { rules, skip } = ui().ready ?? {};
  const schemaType = schema.get(type) as { title?: string } | undefined;
  const made =
    !schemaType || skip?.includes(type)
      ? []
      : (rules?.[type] ??
        deriveReadyRules(fieldNamesOf(schemaType), (schemaType.title ?? 'page').toLowerCase()));
  byType.set(type, made);
  return made;
}
