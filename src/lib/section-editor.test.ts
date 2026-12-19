// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Gate for the section editor's tabs (Words, Pictures, Look, More) and its header logic.
// Every field of every section type must sit in exactly one tab. The field list comes from
// src/lib/sanity.types.ts (what `npm run typegen` writes from the schema). A field nobody placed is
// not a failure: its name is guessed at, and failing that it goes under More. A site moves one with
// `sections.tabs` in studioInterface.config.ts.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  FIELD_GROUPS,
  PICTURE_CHOICE_FIELDS,
  SECTION_GROUP_ORDER,
  TYPE_DEFAULT_GROUP,
  groupForField,
  isPictureChoice,
  pictureChoiceKey,
  planSectionGroups,
  plainTypeTitle,
  positionLabel,
  presentationIntentHref,
  previewPathFor,
  problemsByGroup,
  sectionDisplayName,
  sectionPathString,
  sectionPosition,
} from './section-editor.ts';

interface ParsedField {
  name: string;
  /** The literal values when the field is a string or number union (an option list). */
  literals: string[] | null;
}

/** Every section type in the generated types, with its top-level fields. */
function sectionTypes(): Map<string, ParsedField[]> {
  const src = readFileSync(new URL('./sanity.types.ts', import.meta.url), 'utf8');
  const lines = src.split('\n');
  const out = new Map<string, ParsedField[]>();
  for (let i = 0; i < lines.length; i++) {
    if (!/^export type \w+ = \{$/.test(lines[i])) continue;
    const t = /^ {2}_type: '(\w+)';/.exec(lines[i + 1] ?? '');
    if (!t || !t[1].endsWith('Section')) continue;
    const fields: ParsedField[] = [];
    for (let j = i + 2; j < lines.length && lines[j] !== '};'; j++) {
      const f = /^ {2}(\w+)\??:\s*(.*)$/.exec(lines[j]);
      if (!f || f[1].startsWith('_')) continue;
      // Gather the type text up to the next top-level field.
      let text = f[2];
      for (let k = j + 1; k < lines.length && /^ {4}/.test(lines[k]); k++) text += lines[k];
      const literals = /^[\s|]*('[^']*'|\d+)(\s*\|\s*('[^']*'|\d+))*\s*;?$/.test(text)
        ? [...text.matchAll(/'([^']*)'|(\d+)/g)].map((m) => m[1] ?? m[2])
        : null;
      fields.push({ name: f[1], literals });
    }
    out.set(t[1], fields);
  }
  return out;
}

const TYPES = sectionTypes();

describe('section editor tabs', () => {
  it('lists each field name in one tab only', () => {
    const seen = new Map<string, string>();
    for (const g of SECTION_GROUP_ORDER) {
      for (const name of FIELD_GROUPS[g]) {
        assert.ok(!seen.has(name), `${name} is in both ${seen.get(name)} and ${g}`);
        seen.set(name, g);
      }
    }
  });

  it('puts every field of every section type in exactly one tab', () => {
    for (const [type, fields] of TYPES) {
      const plan = planSectionGroups(
        type,
        fields.map((f) => f.name),
      );
      if (!plan) continue;
      // Each field maps to one of the tabs the section shows, and each tab holds a field.
      for (const f of fields) {
        assert.equal(typeof plan.fieldGroups[f.name], 'string');
        assert.ok(plan.groups.some((g) => g.name === plan.fieldGroups[f.name]));
      }
      for (const g of plan.groups) {
        assert.ok(
          Object.values(plan.fieldGroups).includes(g.name),
          `${type} shows an empty ${g.name} tab`,
        );
      }
      assert.equal(plan.groups.filter((g) => g.default).length, 1, `${type} needs one opening tab`);
    }
  });

  it('opens a section on a tab it has', () => {
    for (const [type, group] of Object.entries(TYPE_DEFAULT_GROUP)) {
      const fields = TYPES.get(type);
      if (!fields) continue; // not a section on this site
      assert.ok(
        fields.some((f) => (groupForField(type, f.name) ?? 'more') === group),
        `${type} opens on an empty ${group} tab`,
      );
    }
  });

  it('skips tabs when every field lands in the same one', () => {
    assert.equal(planSectionGroups('calendarSubscribeSection', ['heading', 'intro']), null);
    assert.equal(planSectionGroups('syncedSection', ['preset']), null);
  });

  it('opens a gallery on its pictures and a text block on its words', () => {
    const gallery = planSectionGroups('gallerySection', ['heading', 'images', 'columns', 'look']);
    assert.equal(gallery?.groups.find((g) => g.default)?.name, 'pictures');
    const hero = planSectionGroups('heroSection', ['headline', 'backgroundImage', 'size']);
    assert.deepEqual(
      hero?.groups.map((g) => g.name),
      ['words', 'pictures', 'look'],
    );
    assert.equal(hero?.groups.find((g) => g.default)?.name, 'words');
  });

  it('sends an unplaced field to More rather than hiding it', () => {
    const plan = planSectionGroups('heroSection', ['headline', 'somethingNew']);
    assert.equal(plan?.fieldGroups.somethingNew, 'more');
  });
});

describe('picture choices', () => {
  it('only draws fields that have an option list', () => {
    for (const key of PICTURE_CHOICE_FIELDS) {
      const [type, field] = key.split('.');
      const owners =
        type === '*'
          ? [...TYPES].filter(([, fs]) => fs.some((f) => f.name === field))
          : [...TYPES].filter(([name]) => name === type);
      for (const [owner, fields] of owners) {
        const f = fields.find((x) => x.name === field);
        if (!f) continue; // this site's section has no such choice
        assert.ok(f.literals && f.literals.length >= 2, `${owner}.${field} has no option list`);
      }
    }
  });

  it('never draws a colour (rule 9)', () => {
    for (const key of PICTURE_CHOICE_FIELDS) {
      assert.ok(!/look|tone|surface|background|accent|color|colour/i.test(key.split('.')[1]), key);
    }
  });

  it('resolves shared and per-type keys', () => {
    assert.equal(pictureChoiceKey('gallerySection', 'columns'), '*.columns');
    assert.equal(pictureChoiceKey('heroSection', 'size'), 'heroSection.size');
    assert.equal(pictureChoiceKey('heroSection', 'headline'), undefined);
    assert.equal(isPictureChoice('richTextSection', 'align'), true);
    assert.equal(isPictureChoice('noticeSection', 'urgency'), false);
  });
});

describe('section position', () => {
  const items = [{ _key: 'a' }, { _key: 'b' }, { _key: 'c' }];
  it('counts from one and finds the neighbours', () => {
    assert.deepEqual(sectionPosition(items, 'b'), {
      number: 2,
      total: 3,
      prevKey: 'a',
      nextKey: 'c',
    });
    assert.deepEqual(sectionPosition(items, 'a'), { number: 1, total: 3, nextKey: 'b' });
    assert.deepEqual(sectionPosition(items, 'c'), { number: 3, total: 3, prevKey: 'b' });
  });
  it('returns null when the section is not in the list', () => {
    assert.equal(sectionPosition(items, 'z'), null);
    assert.equal(sectionPosition(undefined, 'a'), null);
    assert.equal(sectionPosition(items, undefined), null);
  });
  it('says it plainly', () => {
    assert.equal(positionLabel({ number: 3, total: 9 }), 'Section 3 of 9');
    assert.equal(positionLabel({ number: 1, total: 1 }), 'The only section');
  });
});

describe('see it on the page', () => {
  it('builds a Presentation edit intent focused on the section', () => {
    assert.equal(sectionPathString('pageBuilder', 'k1'), 'pageBuilder[_key=="k1"]');
    const href = presentationIntentHref({
      basePath: '/studio/',
      id: 'drafts.abc',
      type: 'page',
      arrayField: 'pageBuilder',
      key: 'k1',
      previewPath: '/preview/find-us',
    });
    assert.equal(
      href,
      '/studio/intent/edit/id=abc;type=page;mode=presentation;path=pageBuilder%5B_key%3D%3D%22k1%22%5D;preview=%2Fpreview%2Ffind-us',
    );
  });
});

describe('header words', () => {
  it('drops the bracketed explanation from a type name', () => {
    assert.equal(plainTypeTitle('Opening banner (big page opener)', 'x'), 'Opening banner');
    assert.equal(plainTypeTitle('Image + text (side by side)', 'x'), 'Image + text');
    assert.equal(plainTypeTitle(undefined, 'Section'), 'Section');
  });
  it('reads the section heading, first field with words wins', () => {
    assert.equal(sectionDisplayName({ heading: '  Find us  here ' }), 'Find us here');
    assert.equal(sectionDisplayName({ headline: '', heading: 'B' }), 'B');
    assert.equal(sectionDisplayName({ images: [] }), undefined);
    assert.equal(sectionDisplayName({ quote: 'x'.repeat(100) }, 10), `${'x'.repeat(9)}…`);
  });
});

describe('problem counts by tab', () => {
  const groupsOf = (f: string) =>
    ({ headline: ['words', 'all-fields'], image: ['pictures', 'all-fields'] })[f] ?? ['all-fields'];
  it('counts errors and warnings under the form, by tab', () => {
    const base = ['pageBuilder', { _key: 'k1' }];
    const res = problemsByGroup(
      [
        { level: 'warning', path: ['pageBuilder', { _key: 'k1' }, 'headline'] },
        { level: 'error', path: ['pageBuilder', { _key: 'k1' }, 'headline'] },
        { level: 'error', path: ['pageBuilder', { _key: 'k1' }, 'image', 'alt'] },
        { level: 'error', path: ['pageBuilder', { _key: 'k2' }, 'image'] },
        { level: 'info', path: ['pageBuilder', { _key: 'k1' }, 'image'] },
      ],
      base,
      groupsOf,
    );
    assert.equal(res.words.errors, 1);
    assert.equal(res.words.warnings, 1);
    // The first error wins over an earlier warning for "jump to it".
    assert.deepEqual(res.words.first, ['pageBuilder', { _key: 'k1' }, 'headline']);
    assert.equal(res.pictures.errors, 1);
    assert.equal(res['all-fields'].errors, 2);
  });
  it('reads a document root too', () => {
    const res = problemsByGroup([{ level: 'error', path: ['title'] }], [], () => ['content']);
    assert.equal(res.content.errors, 1);
  });
});

describe('preview path', () => {
  const singles = { homePage: '/preview', contactPage: '/preview/contact' };
  it('finds a singleton, a page and nothing', () => {
    assert.equal(previewPathFor('contactPage', undefined, singles), '/preview/contact');
    assert.equal(previewPathFor('page', 'find-us', singles), '/preview/find-us');
    assert.equal(previewPathFor('page', 'home', singles), '/preview');
    assert.equal(previewPathFor('page', undefined, singles), undefined);
    assert.equal(previewPathFor('sectionPreset', 'x', singles), undefined);
  });
});
