// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// The Studio interface's settings: an empty config is complete, and a site's choices win.
import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { evaluate, parse } from 'groq-js';
import {
  DEFAULT_GROUPS,
  editorOn,
  groupTools,
  homeSettings,
  interfaceOn,
  isPageType,
  menuSettings,
  mergeInterface,
  nameLines,
  nameQuery,
  cornerSizes,
  picturesOn,
  sectionEditorOn,
  setInterface,
} from './studio-interface.ts';

afterEach(() => setInterface({}));

describe('the name a document goes by', () => {
  it("uses the site's own field for a type, and the usual ones for the rest", async () => {
    const dataset = [
      { _type: 'photo', image: { alt: 'A red barn' } },
      { _type: 'page', title: 'Visit' },
    ];
    const run = async (names?: Record<string, string>) =>
      (await evaluate(parse(`*[]{"n": ${nameQuery(names)}}.n`), { dataset })).get();
    assert.deepEqual(await run({ photo: 'image.alt' }), ['A red barn', 'Visit']);
    assert.deepEqual(await run(), [null, 'Visit']);
  });
});

describe('switches', () => {
  it('everything is on for an empty config', () => {
    setInterface({});
    assert.deepEqual([interfaceOn(), editorOn(), sectionEditorOn()], [true, true, true]);
  });
  it('the editor turns off alone, and takes the section windows with it', () => {
    setInterface({ editor: { enabled: false } });
    assert.deepEqual([interfaceOn(), editorOn(), sectionEditorOn()], [true, false, false]);
  });
  it('the section windows turn off alone', () => {
    setInterface({ editor: { sections: false } });
    assert.deepEqual([editorOn(), sectionEditorOn()], [true, false]);
  });
  it('off means all of it', () => {
    setInterface({ enabled: false });
    assert.deepEqual([interfaceOn(), editorOn(), sectionEditorOn()], [false, false, false]);
  });
});

describe('the menu', () => {
  const tool = (name: string) => ({ name });
  it('never loses a tool: one no group names goes under More', () => {
    const tools = ['home', 'structure', 'brand-kit', 'site-guide', 'releases'].map(tool);
    const groups = groupTools(tools, menuSettings({}));
    const shown = groups.flatMap((g) => g.tools.map((t) => ('name' in t ? t.name : t.title)));
    assert.deepEqual(shown, ['home', 'structure', 'brand-kit']); // the guide is in the foot
    assert.equal(groups.at(-1)?.title, 'More');
  });
  it('mixes tools with lists, documents and fields, and hides what a person cannot open', () => {
    const row = { title: 'Stories', to: { pane: 'journal;journalEntry' } };
    const field = { title: 'Gallery', to: { doc: 'homePage', field: 'gallery' } };
    const menu = menuSettings({
      menu: { groups: [{ title: 'Work', tools: [row, 'media', field] }] },
    });
    const all = groupTools(['structure', 'media'].map(tool), menu);
    assert.deepEqual(all[0].tools, [row, tool('media'), field]);
    const some = groupTools([tool('media')], menu);
    assert.deepEqual(some[0].tools, [tool('media')]);
  });
  it('a tool under a name of its own is not repeated under More', () => {
    const photos = { title: 'Photos', to: { tool: 'media' } };
    const menu = menuSettings({ menu: { groups: [{ title: 'Work', tools: [photos] }] } });
    const groups = groupTools([tool('media')], menu);
    assert.deepEqual(groups, [{ title: 'Work', tools: [photos] }]);
  });
  it('a group can fold, but only when it has a heading to press', () => {
    const groups = groupTools([tool('a'), tool('b')], {
      ...menuSettings({}),
      groups: [
        { title: '', tools: ['a'], fold: 'closed' },
        { title: 'Rare', tools: ['b'], fold: 'closed' },
      ],
    });
    assert.deepEqual(
      groups.map((g) => g.fold),
      [undefined, 'closed'],
    );
  });
  it('skips a group whose tools this person does not have', () => {
    const groups = groupTools([tool('home')], menuSettings({}));
    assert.equal(groups.length, 1);
  });
  it('names each tool once across the default groups', () => {
    const names = DEFAULT_GROUPS.flatMap((g) => g.tools);
    assert.equal(new Set(names).size, names.length);
  });
  it('keeps the width usable', () => {
    assert.equal(menuSettings({ menu: { width: 90 } }).width, 200);
    assert.equal(menuSettings({ menu: { width: 900 } }).width, 320);
  });
});

describe('Home', () => {
  it('each arrangement has its own cards, with none drawn twice', () => {
    const seen = new Set<string>();
    for (const arrangement of ['columns', 'focus', 'board', 'split'] as const) {
      const { cards } = homeSettings({ home: { arrangement } });
      const flat = cards.flat();
      assert.equal(new Set(flat).size, flat.length, arrangement);
      for (const must of ['website', 'needs', 'recent', 'coming', 'visitors', 'week']) {
        assert.ok((flat as string[]).includes(must), `${arrangement} has no ${must}`);
      }
      seen.add(JSON.stringify(cards));
    }
    assert.equal(seen.size, 4);
  });
  it("a site's own cards win", () => {
    assert.deepEqual(homeSettings({ home: { cards: [['recent']] } }).cards, [['recent']]);
  });
});

describe('merging and names', () => {
  it('merges objects, replaces lists, and leaves the base alone', () => {
    const base = { menu: { width: 240, foot: ['site-guide'] } };
    const out = mergeInterface(base, { menu: { foot: [] }, home: { line: 'Hi' } });
    assert.deepEqual(out, { menu: { width: 240, foot: [] }, home: { line: 'Hi' } });
    assert.deepEqual(base.menu.foot, ['site-guide']);
  });
  it('splits a long name at its last of or for', () => {
    assert.equal(nameLines('Friends of the River', {}).name, 'the River');
    assert.equal(nameLines('Short Name', {}).name, 'Short Name');
  });
  it('archives pages unless the site says otherwise', () => {
    assert.equal(isPageType('page'), true);
    setInterface({ pageTypes: [] });
    assert.equal(isPageType('page'), false);
  });
});

// -----------------------------------------------------------------------------
// House rules for src/sanity/interface/
// -----------------------------------------------------------------------------

const DIR = resolve(import.meta.dirname, '..', 'sanity', 'interface');
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : [p];
  });

describe('page pictures', () => {
  it('have their own corners: round buttons never make pill-shaped pictures', () => {
    assert.deepEqual(cornerSizes({ buttonCorners: 999 }, 12), {
      card: 12,
      button: 999,
      picture: 6,
    });
    assert.equal(cornerSizes({}, 3).picture, 2);
    assert.equal(cornerSizes({ pictureCorners: 0 }, 14).picture, 0);
  });
  it('are on unless the site turns them off', () => {
    assert.equal(picturesOn(), true);
    setInterface({ pictures: false });
    assert.equal(picturesOn(), false);
    setInterface({ pictures: true });
    assert.equal(picturesOn(), true);
  });
});

describe('the shared code', () => {
  it("takes Sanity's private names in one file only", () => {
    const users = files(DIR).filter((f) => readFileSync(f, 'utf8').includes('_dangerously_use'));
    assert.deepEqual(
      users.map((f) => f.slice(DIR.length + 1)),
      ['internals.ts'],
    );
  });
  it('is all marked PORTABLE, and holds no scaffold marker', () => {
    for (const f of files(DIR)) {
      const text = readFileSync(f, 'utf8');
      assert.ok(text.startsWith('// PORTABLE:'), f);
      assert.ok(!/\/\/ scaffold:/.test(text), f);
    }
  });
});
