// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Every slug field in the Studio has the shared address rule (PORTS.md card 245). Walks the real
// schema and runs each field's own checks, so a type added later cannot be forgotten.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { registerSchemaHooks } from './load-schema.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
registerSchemaHooks(ROOT);
const index = process.env.SANITY_SCHEMA_INDEX || 'src/sanity/schemaTypes/index.ts';
const schema = await import(new URL(`../../${index}`, import.meta.url).href);
const types = schema[process.env.SANITY_SCHEMA_EXPORT || 'schemaTypes'];

/** Collects the custom checks a field adds, with their level. */
function checksOf(field) {
  const found = [];
  const rule = () => {
    const mine = [];
    const proxy = new Proxy(
      {},
      {
        get: (_t, name) => (arg) => {
          if (name === 'custom') {
            const check = { run: arg, level: 'error' };
            mine.push(check);
            found.push(check);
          }
          if (name === 'warning' || name === 'info') mine.forEach((c) => (c.level = name));
          return proxy;
        },
      },
    );
    return proxy;
  };
  const validation = field.validation;
  if (typeof validation === 'function') {
    // A list of rules starts each from the same Rule, so give every access a fresh one.
    const fresh = new Proxy({}, { get: (_t, name) => (arg) => rule()[name](arg) });
    validation(fresh);
  }
  return found;
}

/** The problems a field reports for `address`, when the published copy has `live`. */
async function problems(field, address, live) {
  const shape = (v) => (field.type === 'slug' ? { _type: 'slug', current: v } : v);
  const context = {
    document: { _id: 'drafts.x' },
    path: [field.name],
    getClient: () => ({
      fetch: async () => (live === undefined ? null : { _id: 'x', [field.name]: shape(live) }),
    }),
  };
  const out = { error: 0, warning: 0 };
  for (const { run, level } of checksOf(field)) {
    if (typeof (await run(shape(address), context)) === 'string') out[level] += 1;
  }
  return out;
}

const fields = types.flatMap((t) =>
  t.type === 'document'
    ? (t.fields ?? [])
        .filter((f) => f.type === 'slug' || (f.name === 'slug' && f.type === 'string'))
        .map((f) => ({ name: `${t.name}.${f.name}`, field: f }))
    : [],
);

describe('the address rule', () => {
  it('finds the slug fields', () => assert.ok(fields.length > 0));

  for (const { name, field } of fields) {
    it(`${name} uses it`, async () => {
      const add = 'add `validation: addressRule()` (src/sanity/addressRule.ts)';
      for (const bad of ['Christmas Eve 2026', 'Christmas_Eve_2026', 'a/b', '🎄']) {
        assert.ok((await problems(field, bad)).error, `${name} takes "${bad}": ${add}`);
        assert.ok((await problems(field, bad, 'old')).error, `${name} takes a change to "${bad}"`);
      }
      assert.equal((await problems(field, 'christmas-eve-2026')).error, 0);
      // Already on the website: it must still publish, with a warning.
      const old = await problems(field, 'Christmas_Eve_2026', 'Christmas_Eve_2026');
      assert.equal(
        old.error,
        0,
        `${name} stops a page that is already live from publishing: ${add}`,
      );
      assert.equal(old.warning, 1);
    });
  }
});
