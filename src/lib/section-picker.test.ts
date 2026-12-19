// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// The pure parts of the "Add a section" dialog (section-picker.ts): names, search,
// suggestions, where a new section goes, and the card rows' headings.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SECTION_CATALOG,
  describeSection,
  insertTarget,
  fieldTitleForPath,
  moveEvent,
  moveState,
  problemMessage,
  rowPosition,
  searchSections,
  markerName,
  sectionHeadline,
  slotLabel,
  splitTitle,
  suggestSections,
  type SearchEntry,
} from './section-picker.ts';
import { setInterface } from './studio-interface.ts';

const ENTRIES: SearchEntry[] = Object.entries(SECTION_CATALOG).map(([type, info]) => ({
  type,
  ...info,
}));
const types = (list: SearchEntry[]) => list.map((e) => e.type);

describe('section catalog', () => {
  it('follows the Studio copy rules: no em-dashes, no brackets, a full stop', () => {
    for (const [type, info] of Object.entries(SECTION_CATALOG)) {
      for (const text of [info.name, info.useFor]) {
        assert.ok(!text.includes('—'), `${type}: no em-dashes`);
        assert.ok(!/[()]/.test(text), `${type}: no brackets in "${text}"`);
      }
      assert.match(info.useFor, /[.]$/, `${type}: the use-for line ends with a full stop`);
      assert.ok(info.useFor.length <= 90, `${type}: keep the use-for line to one line`);
    }
  });
});

describe('describeSection and splitTitle', () => {
  it('splits a bracketed schema title into a name and a line', () => {
    assert.deepEqual(splitTitle('Opening banner (big page opener)'), {
      name: 'Opening banner',
      useFor: 'Big page opener.',
    });
    assert.deepEqual(splitTitle('Tabs'), { name: 'Tabs', useFor: '' });
  });

  it('prefers the catalog, then the schema title, then the type name', () => {
    assert.equal(describeSection('heroSection', 'whatever').name, 'Opening banner');
    assert.equal(
      describeSection('newThingSection', 'New thing (for a test)').useFor,
      'For a test.',
    );
    assert.equal(describeSection('newThingSection').name, 'New thing');
  });
});

describe('searchSections', () => {
  it('finds by plain words and synonyms', () => {
    assert.ok(types(searchSections('map', ENTRIES)).slice(0, 2).includes('mapSection'));
    assert.ok(types(searchSections('directions', ENTRIES)).includes('mapSection'));
    assert.equal(types(searchSections('opening hours', ENTRIES))[0], 'hoursSection');
    assert.ok(types(searchSections('photos', ENTRIES)).includes('gallerySection'));
    assert.ok(types(searchSections('youtube', ENTRIES)).includes('videoSection'));
    assert.ok(types(searchSections('questions', ENTRIES)).includes('accordionSection'));
  });

  it('puts the best match first and narrows with more words', () => {
    assert.equal(types(searchSections('photo gallery', ENTRIES))[0], 'gallerySection');
    assert.deepEqual(searchSections('zzzz', ENTRIES), []);
  });

  it('returns everything, in order, for an empty search', () => {
    assert.deepEqual(searchSections('  ', ENTRIES), ENTRIES);
  });

  it('searches the group title too', () => {
    const grouped = ENTRIES.map((e) => ({
      ...e,
      group: e.type === 'tabsSection' ? 'Fold-outs and tabs' : '',
    }));
    assert.ok(types(searchSections('fold-outs', grouped)).includes('tabsSection'));
  });
});

describe('suggestSections', () => {
  const allowed = Object.keys(SECTION_CATALOG);

  it('suggests hours, a map and questions for a visit page', () => {
    const got = suggestSections({ docType: 'page', slug: 'visit', present: [], allowed });
    const t = got.map((s) => s.type);
    assert.deepEqual(t.slice(0, 2), ['hoursSection', 'mapSection']);
    assert.ok(t.includes('accordionSection'));
    assert.equal(got[0].why, 'For a visit page');
  });

  it("puts the site's own suggestions first", () => {
    setInterface({ sections: { suggested: { visit: ['quoteSection'] } } });
    const got = suggestSections({ docType: 'page', slug: 'visit', present: [], allowed });
    setInterface({});
    assert.equal(got[0].type, 'quoteSection');
    assert.equal(got[0].why, 'Often used on this page');
  });

  it('never offers a second once-a-page section, nor a type the list cannot hold', () => {
    const got = suggestSections({
      slug: 'visit',
      present: ['heroSection', 'hoursSection'],
      allowed: allowed.filter((t) => t !== 'mapSection'),
    }).map((s) => s.type);
    assert.ok(!got.includes('hoursSection'));
    assert.ok(!got.includes('mapSection'));
    assert.ok(!got.includes('heroSection'));
  });

  it('fills in from what the page lacks, and caps the list', () => {
    const got = suggestSections({ slug: 'something-else', present: [], allowed }, 4);
    assert.equal(got.length, 4);
    assert.equal(got[0].type, 'heroSection');
    assert.ok(got.some((s) => s.type === 'ctaBandSection'));
  });

  it('reads the home page from its document type', () => {
    const got = suggestSections({ docType: 'homePage', present: ['heroSection'], allowed });
    assert.equal(got[0].why, 'For the home page');
  });
});

describe('insertTarget', () => {
  const keys = ['a', 'b', 'c'];
  it('appends to an empty list, as Sanity’s own Add item does', () => {
    assert.deepEqual(insertTarget([], 0), { position: 'after', referenceItem: -1 });
  });
  it('slot 0 goes before the first section', () => {
    assert.deepEqual(insertTarget(keys, 0), { position: 'before', referenceItem: { _key: 'a' } });
  });
  it('a middle slot goes before that section', () => {
    assert.deepEqual(insertTarget(keys, 2), { position: 'before', referenceItem: { _key: 'c' } });
  });
  it('the last slot goes after the last section', () => {
    assert.deepEqual(insertTarget(keys, 3), { position: 'after', referenceItem: { _key: 'c' } });
  });
  it('clamps a slot out of range, and falls back to an index with no key', () => {
    assert.deepEqual(insertTarget(keys, 99), { position: 'after', referenceItem: { _key: 'c' } });
    assert.deepEqual(insertTarget(keys, -4), { position: 'before', referenceItem: { _key: 'a' } });
    assert.deepEqual(insertTarget([undefined, 'b'], 0), { position: 'before', referenceItem: 0 });
  });
});

describe('slotLabel', () => {
  const names = ['Welcome', 'Opening hours', 'Invitation band'];
  it('says where in words', () => {
    assert.equal(slotLabel([], 0), 'It will be the first section on this page.');
    assert.match(slotLabel(names, 0), /top, above “Welcome”/);
    assert.match(slotLabel(names, 1), /between “Welcome” and “Opening hours”/);
    assert.match(slotLabel(names, 3), /end, after “Invitation band”/);
  });
});

describe('sectionHeadline', () => {
  it('reads the heading, then other words', () => {
    assert.equal(sectionHeadline({ heading: 'Come as you *are*' }), 'Come as you are');
    assert.equal(sectionHeadline({ title: 'Our story' }), 'Our story');
    assert.equal(sectionHeadline({ heading: '  ', eyebrow: 'Welcome' }), 'Welcome');
  });
  it('reads Portable Text and trims long words', () => {
    const body = [{ _type: 'block', children: [{ text: 'Hello ' }, { text: 'friends' }] }];
    assert.equal(sectionHeadline({ text: body }), 'Hello friends');
    assert.equal(sectionHeadline({ heading: 'x'.repeat(100) }, 20).length, 20);
  });
  it('is empty for a section with no words yet', () => {
    assert.equal(sectionHeadline({ _type: 'spacerSection' }), '');
    assert.equal(sectionHeadline(null), '');
  });
});

describe('markerName', () => {
  const list = [{ value: 'hero', title: 'Hero' }];
  const marker = { fields: [{ name: 'section', type: { options: { list } } }] };
  it('names a built-in section from its choice in the schema', () => {
    assert.equal(markerName({ _type: 'homeSectionMarker', section: 'hero' }, marker), 'Hero');
  });
  it('is empty for an unknown choice and for ordinary sections', () => {
    assert.equal(markerName({ section: 'gone' }, marker), '');
    assert.equal(markerName({ section: 'hero' }, { fields: [] }), '');
    assert.equal(markerName({ heading: '' }, marker), '');
    assert.equal(markerName(null, undefined), '');
  });
  it("uses the type's own preview when it has no heading field", () => {
    const notice = {
      fields: [{ name: 'message' }],
      preview: {
        select: { message: 'message', first: 'rows.0.label' },
        prepare: (p: Record<string, unknown>) => ({ title: p.message || p.first || 'Notice' }),
      },
    };
    assert.equal(markerName({ message: 'Closed  Friday' }, notice), 'Closed Friday');
    assert.equal(markerName({ rows: [{ label: '27 miles' }] }, notice), '27 miles');
    assert.equal(markerName({}, notice), 'Notice');
    assert.equal(markerName({ a: 'x' }, { fields: [], preview: { select: { title: 'a' } } }), 'x');
  });
  it('says nothing for an empty heading, or a preview that fails', () => {
    const prepare = () => ({ title: 'Text section' });
    assert.equal(markerName({}, { fields: [{ name: 'heading' }], preview: { prepare } }), '');
    const fails = () => {
      throw new Error('no reference here');
    };
    assert.equal(markerName({}, { fields: [], preview: { prepare: fails } }), '');
  });
});

describe('row position, moves and problem words', () => {
  it('reads the live list, not a stale index', () => {
    assert.deepEqual(rowPosition(['a', 'b', 'c'], 'c', 3), { index: 2, count: 3 });
    assert.deepEqual(rowPosition(['a', 'b'], 'zzz', 1), { index: 1, count: 2 });
  });
  it('disables up on the first row and down on the last', () => {
    assert.deepEqual(moveState(0, 3), { canMoveUp: false, canMoveDown: true });
    assert.deepEqual(moveState(2, 3), { canMoveUp: true, canMoveDown: false });
    assert.deepEqual(moveState(0, 1), { canMoveUp: false, canMoveDown: false });
  });
  it('builds the move event Sanity takes', () => {
    assert.deepEqual(moveEvent(1, 3, 'up'), { fromIndex: 1, toIndex: 0 });
    assert.deepEqual(moveEvent(1, 3, 'down'), { fromIndex: 1, toIndex: 2 });
    assert.equal(moveEvent(0, 3, 'up'), null);
    assert.equal(moveEvent(2, 3, 'down'), null);
  });
  it('names a field from its schema, or from its name', () => {
    const type = {
      fields: [
        { name: 'goalAmount', type: { title: 'Goal amount' } },
        {
          name: 'cards',
          type: { of: [{ fields: [{ name: 'title', type: { title: 'Card title' } }] }] },
        },
        { name: 'raisedSoFar', type: {} },
      ],
    };
    assert.equal(fieldTitleForPath(type, ['goalAmount']), 'Goal amount');
    assert.equal(fieldTitleForPath(type, ['cards', { _key: 'x' }, 'title']), 'Card title');
    assert.equal(fieldTitleForPath(type, ['raisedSoFar']), 'Raised so far');
    assert.equal(fieldTitleForPath(type, []), '');
  });
  it('turns a bare Required into a sentence and leaves other messages alone', () => {
    assert.equal(problemMessage('Required', 'Goal amount'), 'Goal amount is missing');
    assert.equal(problemMessage('Required.', 'Heading'), 'Heading is missing');
    assert.equal(problemMessage('Required', ''), 'Required');
    assert.equal(problemMessage('Add a photo first', 'Photo'), 'Add a photo first');
  });
});
