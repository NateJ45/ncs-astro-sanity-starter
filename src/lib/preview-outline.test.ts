// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// The live preview's page outline (preview-outline.ts): rows, moves, inserts, copies,
// the drag gap, and which section the open editor is on. The patches are applied with a
// tiny stand-in for Sanity's patch language, so each test checks the list that results,
// not only the patch's shape.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  activeSectionKey,
  dropSlot,
  duplicateSection,
  insertAtSlot,
  itemPath,
  moveBy,
  moveToSlot,
  navigatorTab,
  outlineRows,
  removeSection,
  sectionCountLabel,
  setSectionHidden,
  type OutlinePatch,
  type OutlineSection,
} from './preview-outline.ts';

const F = 'pageBuilder';
const page = (...keys: string[]): OutlineSection[] =>
  keys.map((k) => ({ _key: k, _type: 'textSection', heading: `Heading ${k}` }));
const keysOf = (list: OutlineSection[]) => list.map((s) => s._key);

/** Apply the outline's patches to a list, the way Sanity's patch language would. */
function apply(list: OutlineSection[], patches: OutlinePatch[] | null): OutlineSection[] {
  assert.ok(patches, 'expected patches');
  let out = [...list];
  const keyIn = (path: string) => /_key=="([^"]+)"/.exec(path)?.[1];
  for (const p of patches) {
    if ('set' in p) {
      // A field of one section: `pageBuilder[_key=="a"].hidden`.
      for (const [path, value] of Object.entries(p.set)) {
        const field = path.split('.').pop() as string;
        out = out.map((s) => (s._key === keyIn(path) ? { ...s, [field]: value } : s));
      }
    } else if ('unset' in p) {
      for (const path of p.unset) {
        if (path.endsWith('.hidden')) {
          out = out.map((s) => {
            if (s._key !== keyIn(path)) return s;
            const { hidden: _gone, ...rest } = s;
            return rest;
          });
        } else {
          out = out.filter((s) => s._key !== keyIn(path));
        }
      }
    } else if ('setIfMissing' in p) {
      // The list exists already in these tests.
    } else if ('before' in p.insert) {
      const at = out.findIndex((s) => s._key === keyIn((p.insert as { before: string }).before));
      assert.ok(at >= 0, 'insert before a missing key');
      out.splice(at, 0, ...p.insert.items);
    } else {
      const after = (p.insert as { after: string }).after;
      const at = after.endsWith('[-1]')
        ? out.length - 1
        : out.findIndex((s) => s._key === keyIn(after));
      assert.ok(at >= -1, 'insert after a missing key');
      out.splice(at + 1, 0, ...p.insert.items);
    }
  }
  return out;
}

describe('outline rows', () => {
  it('lists every keyed section with its name, heading and place', () => {
    const rows = outlineRows(
      [...page('a', 'b'), { _type: 'textSection' }, { _key: 'c', _type: 'heroSection' }],
      (t) => (t === 'heroSection' ? 'Opening banner' : 'Words'),
      (s) => (typeof s.heading === 'string' ? s.heading : ''),
    );
    assert.deepEqual(
      rows.map((r) => [r.key, r.name, r.headline, r.index]),
      [
        ['a', 'Words', 'Heading a', 0],
        ['b', 'Words', 'Heading b', 1],
        ['c', 'Opening banner', '', 3],
      ],
    );
  });

  it('is empty for a page with no list', () => {
    assert.deepEqual(
      outlineRows(
        undefined,
        () => '',
        () => '',
      ),
      [],
    );
  });
});

describe('moving a section', () => {
  const list = page('a', 'b', 'c', 'd');

  it('moves to any gap, keyed to a neighbour', () => {
    assert.deepEqual(keysOf(apply(list, moveToSlot(F, list, 'd', 0))), ['d', 'a', 'b', 'c']);
    assert.deepEqual(keysOf(apply(list, moveToSlot(F, list, 'a', 4))), ['b', 'c', 'd', 'a']);
    assert.deepEqual(keysOf(apply(list, moveToSlot(F, list, 'a', 2))), ['b', 'a', 'c', 'd']);
    assert.deepEqual(keysOf(apply(list, moveToSlot(F, list, 'c', 1))), ['a', 'c', 'b', 'd']);
  });

  it('takes the item out first, by key', () => {
    const patches = moveToSlot(F, list, 'a', 3);
    assert.deepEqual(patches?.[0], { unset: [itemPath(F, 'a')] });
  });

  it('does nothing for the gaps either side of the section itself', () => {
    assert.equal(moveToSlot(F, list, 'b', 1), null);
    assert.equal(moveToSlot(F, list, 'b', 2), null);
    assert.equal(moveToSlot(F, list, 'zz', 0), null);
  });

  it('moves up and down by one, and stops at the ends', () => {
    assert.deepEqual(keysOf(apply(list, moveBy(F, list, 'c', -1))), ['a', 'c', 'b', 'd']);
    assert.deepEqual(keysOf(apply(list, moveBy(F, list, 'b', 1))), ['a', 'c', 'b', 'd']);
    assert.deepEqual(keysOf(apply(list, moveBy(F, list, 'd', -1))), ['a', 'b', 'd', 'c']);
    assert.equal(moveBy(F, list, 'a', -1), null);
    assert.equal(moveBy(F, list, 'd', 1), null);
  });
});

describe('adding sections', () => {
  const list = page('a', 'b', 'c');
  const fresh = { _key: 'n', _type: 'heroSection' };

  it('puts them in the gap asked for', () => {
    assert.deepEqual(keysOf(apply(list, insertAtSlot(F, list, 0, [fresh]))), ['n', 'a', 'b', 'c']);
    assert.deepEqual(keysOf(apply(list, insertAtSlot(F, list, 2, [fresh]))), ['a', 'b', 'n', 'c']);
    assert.deepEqual(keysOf(apply(list, insertAtSlot(F, list, 3, [fresh]))), ['a', 'b', 'c', 'n']);
    assert.deepEqual(keysOf(apply(list, insertAtSlot(F, list, 99, [fresh]))), ['a', 'b', 'c', 'n']);
  });

  it('keeps a pattern of several in order', () => {
    const two = [fresh, { _key: 'm', _type: 'textSection' }];
    assert.deepEqual(keysOf(apply(list, insertAtSlot(F, list, 1, two))), ['a', 'n', 'm', 'b', 'c']);
  });

  it('makes the list first on an empty page', () => {
    const patches = insertAtSlot(F, [], 0, [fresh]);
    assert.deepEqual(patches[0], { setIfMissing: { [F]: [] } });
    assert.deepEqual(keysOf(apply([], patches)), ['n']);
  });

  it('sends nothing for nothing', () => {
    assert.deepEqual(insertAtSlot(F, list, 0, []), []);
  });
});

describe('removing and copying', () => {
  const list = page('a', 'b', 'c');

  it('removes by key', () => {
    assert.deepEqual(keysOf(apply(list, removeSection(F, 'b'))), ['a', 'c']);
  });

  it('copies just below with fresh keys at every depth', () => {
    const nested: OutlineSection[] = [
      { _key: 'a', _type: 'cardsSection', cards: [{ _key: 'k1', title: 'One' }, { title: 'Two' }] },
      ...page('b'),
    ];
    let n = 0;
    const result = duplicateSection(F, nested, 'a', () => `new${++n}`);
    assert.ok(result);
    const after = apply(nested, result.patches);
    assert.deepEqual(keysOf(after), ['a', result.key, 'b']);
    const copy = after[1] as { cards: { _key: string; title: string }[] };
    assert.deepEqual(
      copy.cards.map((c) => c.title),
      ['One', 'Two'],
    );
    assert.ok(copy.cards.every((c) => c._key.startsWith('new')));
    // The original is untouched.
    assert.equal((nested[0] as { cards: { _key: string }[] }).cards[0]._key, 'k1');
    assert.equal(duplicateSection(F, nested, 'zz'), null);
  });
});

describe('dragging', () => {
  it('drops above a row in its top half and below it in its bottom half', () => {
    assert.equal(dropSlot(2, 5, 60), 2);
    assert.equal(dropSlot(2, 45, 60), 3);
    assert.equal(dropSlot(-1, 10, 60), 0);
    assert.equal(dropSlot(0, 10, 0), 0);
  });
});

describe('the open section and the panel', () => {
  it('reads the section key from the path param', () => {
    assert.equal(activeSectionKey('pageBuilder[_key=="abc"]', F), 'abc');
    assert.equal(activeSectionKey('pageBuilder[_key=="abc"].heading', F), 'abc');
    assert.equal(activeSectionKey("pageBuilder[_key=='x1'].cards[0]", F), 'x1');
    assert.equal(activeSectionKey('title', F), undefined);
    assert.equal(activeSectionKey('additionalSections[_key=="abc"]', F), undefined);
    assert.equal(activeSectionKey(undefined, F), undefined);
  });

  it('counts sections in words', () => {
    assert.equal(sectionCountLabel(0), 'No sections yet');
    assert.equal(sectionCountLabel(1), '1 section');
    assert.equal(sectionCountLabel(9), '9 sections');
  });

  it('keeps a stored choice of panel, else shows the outline when there is one', () => {
    assert.equal(navigatorTab('pages', true), 'pages');
    assert.equal(navigatorTab('page', false), 'page');
    assert.equal(navigatorTab(null, true), 'page');
    assert.equal(navigatorTab('junk', false), 'pages');
  });
});

describe('hide this section', () => {
  it('hiding sets hidden on that one section and nothing else', () => {
    const list = page('a', 'b', 'c');
    const out = apply(list, setSectionHidden(F, 'b', true));
    assert.deepEqual(keysOf(out), ['a', 'b', 'c']);
    assert.equal(out[1].hidden, true);
    assert.equal('hidden' in out[0], false);
    assert.equal('hidden' in out[2], false);
    assert.equal(out[1].heading, 'Heading b', 'everything in it is kept');
  });
  it('showing UNSETS the field, so no false is ever stored', () => {
    const hidden = apply(page('a', 'b'), setSectionHidden(F, 'a', true));
    const shown = apply(hidden, setSectionHidden(F, 'a', false));
    assert.equal('hidden' in shown[0], false);
    assert.deepEqual(setSectionHidden(F, 'a', false), [
      { unset: ['pageBuilder[_key=="a"].hidden'] },
    ]);
    assert.deepEqual(setSectionHidden(F, 'a', true), [
      { set: { 'pageBuilder[_key=="a"].hidden': true } },
    ]);
  });
  it('a row is tagged hidden only when it is hidden', () => {
    const list = [
      ...page('a'),
      { ...page('b')[0], hidden: true },
      { ...page('c')[0], hidden: false },
    ];
    const rows = outlineRows(
      list,
      () => 'Words',
      () => '',
    );
    assert.deepEqual(
      rows.map((r) => r.hidden),
      [undefined, true, undefined],
    );
  });
});
