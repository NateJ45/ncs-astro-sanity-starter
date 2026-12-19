// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  blockTexts,
  checkedOn,
  guideContents,
  guideLinks,
  guideTexts,
  guideTree,
  isSection,
  knownFixes,
  markWords,
  neighbours,
  parseGuideLink,
  plainText,
  readMinutes,
  readTicks,
  relatedGuides,
  searchGuides,
  type KitGuideBlock,
  type WikiGuide,
} from './guide-wiki.ts';
import { findGuide } from './studio-look.ts';

const guide = (slug: string, category: string, title: string, body: KitGuideBlock[] = []) =>
  ({ slug, category, title, lead: `About ${title}.`, body }) satisfies WikiGuide;

const A = guide('a', 'One', 'Change a picture', [
  { kind: 'h', text: 'What alt text is' },
  { kind: 'p', text: 'One plain sentence, see [the logo](guide:c#The small one).' },
  {
    kind: 'fold',
    fix: true,
    title: 'My picture is cut off',
    body: [{ kind: 'p', text: 'Move the `hotspot` circle onto the face.' }],
  },
  { kind: 'seealso', items: ['c', 'Change the menu'] },
]);
const B = guide('b', 'Two', 'Change the menu', [
  { kind: 'table', head: ['Word', 'Meaning'], rows: [['Footer', 'The bottom of the page']] },
]);
const C = guide('c', 'One', 'Change the logo', [{ kind: 'h', text: 'The small one' }]);
const ALL = [A, B, C];

describe('the block format', () => {
  it('reads every string a block draws, inside fold-outs and tables too', () => {
    const text = A.body.flatMap(blockTexts).join(' | ');
    assert.match(text, /hotspot/);
    assert.match(B.body.flatMap(blockTexts).join(' '), /Footer.*bottom of the page/);
  });
  it('a retired video block is nothing to read', () => {
    assert.deepEqual(blockTexts({ kind: 'video', key: 'x' }), []);
  });
  it('takes the marks off for search and reading', () => {
    assert.equal(
      plainText('Press `Publish`, **now**, see [this](guide:a).'),
      'Press Publish, now, see this.',
    );
  });
});

describe('the page furniture', () => {
  it('lists the headings with the addresses links use', () => {
    assert.deepEqual(guideContents(A), [{ text: 'What alt text is', slug: 'what-alt-text-is' }]);
    assert.ok(isSection('What alt text is', 'What alt text is'));
    assert.ok(isSection('what-alt-text-is', 'What alt text is'));
    assert.ok(!isSection(undefined, 'What alt text is'));
  });
  it('never says zero minutes', () => {
    assert.equal(readMinutes(C), 1);
    const long = guide('l', 'One', 'Long', [{ kind: 'p', text: 'word '.repeat(900) }]);
    assert.ok(readMinutes(long) >= 4);
  });
  it('writes the date in words, the same day in every time zone, and skips a bad one', () => {
    assert.match(checkedOn('2026-12-19') ?? '', /19/);
    assert.match(checkedOn('2026-12-19') ?? '', /December/);
    assert.equal(checkedOn('soon'), null);
    assert.equal(checkedOn(undefined), null);
  });
});

describe('the optional parts', () => {
  const D: WikiGuide = {
    ...guide('d', 'One', 'Post a story', [
      { kind: 'steps', items: ['Open it.', { text: 'Press `Save`.', see: 'a green line.' }] },
      { kind: 'copy', label: 'A reply', text: 'Thank you, see [our page](https://example.com).' },
    ]),
    takes: 'Five minutes',
    cost: 'Free',
    ready: ['One photo'],
    was: ['old-story', 'news'],
  };
  it('are read by search and by the wording check', () => {
    const text = guideTexts(D).join(' | ');
    for (const part of ['Five minutes', 'Free', 'One photo', 'a green line', 'Thank you'])
      assert.ok(text.includes(part), part);
    assert.deepEqual(guideLinks(D), ['https://example.com']);
    assert.equal(searchGuides([A, D], 'green')[0].guide.slug, 'd');
  });
  it('an old address opens the guide it became, and a live one wins', () => {
    assert.equal(findGuide([A, D], 'news')?.slug, 'd');
    assert.equal(findGuide([D, { ...B, slug: 'news' }], 'news')?.slug, 'news');
    assert.equal(findGuide([A, D], 'gone'), undefined);
  });
  it('a section can have a second level, in the order the guides come', () => {
    const tree = guideTree([{ ...A, group: 'Photos' }, C, { ...D, group: 'Photos' }], ['One']);
    assert.deepEqual(
      tree[0].parts.map((p) => [p.title, p.guides.map((g) => g.slug)]),
      [
        [undefined, ['c']],
        ['Photos', ['a', 'd']],
      ],
    );
  });
});

describe('the order of the pages', () => {
  it('follows the sections, not the file', () => {
    const tree = guideTree(ALL, ['One', 'Two']);
    assert.deepEqual(
      tree.map((s) => s.guides.map((g) => g.slug)),
      [['a', 'c'], ['b']],
    );
    const n = neighbours(ALL, ['One', 'Two'], 'c');
    assert.equal(n.previous?.slug, 'a');
    assert.equal(n.next?.slug, 'b');
    assert.equal(neighbours(ALL, ['One', 'Two'], 'a').previous, undefined);
  });
  it('finds related guides by slug or title', () => {
    assert.deepEqual(
      relatedGuides(A, ALL).map((g) => g.slug),
      ['c', 'b'],
    );
  });
  it('gathers the fold-outs marked as fixes', () => {
    assert.deepEqual(
      knownFixes(ALL).map((f) => [f.guide.slug, f.problem]),
      [['a', 'My picture is cut off']],
    );
  });
});

describe('search', () => {
  it('puts a title before a word in the text', () => {
    assert.equal(searchGuides(ALL, 'logo')[0].guide.slug, 'c');
  });
  it('finds a word inside a fold-out and shows its line without the marks', () => {
    const [hit] = searchGuides(ALL, 'hotspot');
    assert.equal(hit.guide.slug, 'a');
    assert.match(JSON.stringify(hit), /Move the hotspot circle/);
  });
  it('needs every word, and nothing typed finds nothing', () => {
    assert.equal(searchGuides(ALL, 'logo zebra').length, 0);
    assert.equal(searchGuides(ALL, '  ').length, 0);
  });
  it('marks the words it found and loses none of the line', () => {
    const parts = markWords('Change the Logo today', 'logo');
    assert.equal(parts.map((p) => p.text).join(''), 'Change the Logo today');
    assert.deepEqual(
      parts.filter((p) => p.hit).map((p) => p.text),
      ['Logo'],
    );
  });
});

describe('links and ticks', () => {
  it('reads guide links and web links, and refuses the rest', () => {
    assert.deepEqual(parseGuideLink('guide:c#The small one'), {
      to: 'guide',
      slug: 'c',
      section: 'The small one',
    });
    assert.equal(parseGuideLink('https://example.com/')?.to, 'web');
    assert.equal(parseGuideLink('javascript:alert(1)'), null);
    assert.deepEqual(guideLinks(A), ['guide:c#The small one']);
  });
  it('survives anything kept in the browser', () => {
    assert.deepEqual(readTicks('["a","b"]'), ['a', 'b']);
    assert.deepEqual(readTicks('{oops'), []);
    assert.deepEqual(readTicks(null), []);
  });
});
