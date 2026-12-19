// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// The "Hide this section" rule: only an explicit true hides, and a page of nothing but hidden
// sections is simply an empty list (it must still build).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { inheritHidden, isHidden, withoutHidden } from './section-hidden.ts';
import { expandSyncedSections } from './authoring.ts';

// Not every site has the starter's color cadence; without it those two checks are skipped.
type Classify = (
  sections: { _type: string; _key: string }[],
  id: string,
) => { surface?: unknown }[];
const cadenceFile = new URL('./sectionCadence.ts', import.meta.url);
const classifySections: Classify | null = existsSync(cadenceFile)
  ? (await import(cadenceFile.href)).classifySections
  : null;
const skip = !classifySections;

describe('isHidden', () => {
  it('hides only on an explicit true', () => {
    assert.equal(isHidden({ _type: 'richTextSection', hidden: true }), true);
    assert.equal(isHidden({ _type: 'richTextSection', hidden: false }), false);
    assert.equal(isHidden({ _type: 'richTextSection' }), false);
    assert.equal(isHidden({ _type: 'richTextSection', hidden: 'true' }), false);
    assert.equal(isHidden(null), false);
    assert.equal(isHidden(undefined), false);
  });
});

describe('withoutHidden', () => {
  const a = { _type: 'heroSection', _key: 'a' };
  const b = { _type: 'richTextSection', _key: 'b', hidden: true };
  const c = { _type: 'richTextSection', _key: 'c', hidden: false };
  it('drops hidden sections and keeps the rest in order, untouched', () => {
    const list = [a, b, c];
    const out = withoutHidden(list);
    assert.deepEqual(
      out.map((s) => s._key),
      ['a', 'c'],
    );
    assert.equal(out[0], a);
    assert.equal(list.length, 3, 'the input is not changed');
  });
  it('copes with nothing at all', () => {
    assert.deepEqual(withoutHidden(undefined), []);
    assert.deepEqual(withoutHidden(null), []);
  });
  it(
    'a page whose every section is hidden is an empty list the renderer can build',
    { skip },
    () => {
      const all = [
        { _type: 'heroSection', _key: 'h', hidden: true },
        { _type: 'richTextSection', _key: 'r', hidden: true },
      ];
      const rows = classifySections!(withoutHidden(all), 'page');
      assert.deepEqual(rows, []);
    },
  );
  it('a hidden section takes no step in the colour cadence', { skip }, () => {
    const rich = (key: string, hidden?: boolean) => ({
      _type: 'richTextSection',
      _key: key,
      ...(hidden ? { hidden } : {}),
    });
    const withHidden = classifySections!(
      withoutHidden([rich('1'), rich('2', true), rich('3')]),
      'p',
    ).map((r) => r.surface);
    const without = classifySections!([rich('1'), rich('3')], 'p').map((r) => r.surface);
    assert.deepEqual(withHidden, without);
  });
});

describe('inheritHidden', () => {
  it('passes a hidden synced section on to the sections it shows', () => {
    const synced = {
      _type: 'syncedSection',
      _key: 's',
      hidden: true,
      sections: [
        { _type: 'richTextSection', _key: 'x' },
        { _type: 'quoteSection', _key: 'y' },
      ],
    };
    const shown = withoutHidden(expandSyncedSections(inheritHidden([synced])));
    assert.deepEqual(shown, []);
    const kept = expandSyncedSections(inheritHidden([synced]));
    assert.equal(kept.length, 2);
    assert.ok(kept.every((s) => isHidden(s)));
  });
  it('leaves a shown synced section alone', () => {
    const synced = {
      _type: 'syncedSection',
      _key: 's',
      sections: [{ _type: 'richTextSection', _key: 'x' }],
    };
    const [out] = inheritHidden([synced]);
    assert.equal(out, synced);
    assert.equal(withoutHidden(expandSyncedSections([out])).length, 1);
  });
});
