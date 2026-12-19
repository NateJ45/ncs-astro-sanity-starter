// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// The Site Guide's glossary (PORTS.md card 243): the rules, then this site's own list. The
// second half is a gate: a repeated word, an empty meaning or a link to a guide that is gone
// fails here, with the word and what to fix.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { guides as own } from '../sanity/guides/content.ts';
import { GLOSSARY, GLOSSARY_LEAVE_OUT } from '../sanity/guides/glossary.ts';
import {
  byLetter,
  GLOSSARY_SLUG,
  glossaryMatcher,
  glossaryProblems,
  isWordSearch,
  markGuide,
  resolveGlossary,
  searchGlossary,
  termPieces,
  withPlural,
  type GlossaryEntry,
} from './guide-glossary.ts';
import {
  blockTexts,
  guideLinks,
  isSection,
  parseGuideLink,
  type KitGuideBlock,
  type WikiGuide,
} from './guide-wiki.ts';
import { STUDIO_GLOSSARY } from './studio-glossary.ts';

/** A site may export its guides as slugs and blocks only (mas-monograms keeps its own format). */
const guides = (own as Partial<WikiGuide>[]).map(
  (g) => ({ title: '', lead: '', ...g }) as WikiGuide,
);

const GUIDES: WikiGuide[] = [
  { slug: 'a', was: ['old-a'], category: 'C', title: 'Guide A', lead: '', body: [] },
];
const SHARED: GlossaryEntry[] = [
  { word: 'Draft', means: 'Not public yet.', guide: 'old-a#Part' },
  { word: 'Section', means: 'One band of a page.', also: ['block'] },
  { word: 'Synced section', means: 'The same everywhere.', guide: 'gone' },
  { word: 'Web address', means: 'What you type.', also: ['URL'] },
  { word: 'Look', means: 'How it is dressed.', mark: false },
];
const terms = resolveGlossary(SHARED, [], [], GUIDES);

/** The words marked in a guide, as [id, what was written]. */
const marked = (...body: KitGuideBlock[]) =>
  markGuide({ body }, glossaryMatcher(terms))
    .body.flatMap(blockTexts)
    .flatMap(termPieces)
    .filter((p) => p.id)
    .map((p) => [p.id, p.text]);
const p = (text: string): KitGuideBlock => ({ kind: 'p', text });

describe('two lists, one glossary', () => {
  it('is A to Z, and keeps only links to guides this Studio has', () => {
    assert.deepEqual(
      terms.map((t) => t.word),
      ['Draft', 'Look', 'Section', 'Synced section', 'Web address'],
    );
    assert.deepEqual(terms[0].guide, { slug: 'a', title: 'Guide A', section: 'Part' });
    assert.equal(terms[3].guide, undefined);
  });

  it('lets a site reword a shared word, leave one out, and claim another spelling', () => {
    const t = resolveGlossary(
      SHARED,
      [
        { word: 'draft', means: 'Ours.' },
        { word: 'Block', means: 'A building.' },
      ],
      ['Look'],
      GUIDES,
    );
    const draft = t.find((x) => x.id === 'draft');
    assert.equal(draft?.means, 'Ours.');
    assert.equal(draft?.guide?.slug, 'a', 'what the site does not give stays');
    assert.ok(!t.some((x) => x.word === 'Look'));
    assert.deepEqual(t.find((x) => x.id === 'section')?.also, []);
  });
  it('keeps the shared meaning when an entry only gives something else', () => {
    const t = resolveGlossary(SHARED, [{ word: 'draft', mark: false }], [], GUIDES);
    const draft = t.find((x) => x.id === 'draft');
    assert.equal(draft?.means, SHARED.find((s) => s.word === 'Draft')?.means);
    assert.equal(draft?.mark, false);
  });
});

describe('finding the words', () => {
  it('marks the first use only, in any case, in plurals and other spellings', () => {
    assert.deepEqual(marked(p('A DRAFT, then drafts.'), p('One draft, two URLs.')), [
      ['draft', 'DRAFT'],
      ['web-address', 'URLs'],
    ]);
    assert.deepEqual(withPlural('Web address')[1], 'web addresses');
    assert.deepEqual(withPlural('Gallery')[1], 'galleries');
    assert.deepEqual(withPlural('Display')[1], 'displays');
  });

  it('takes whole words, and the longest phrase', () => {
    assert.deepEqual(marked(p('Redrafted drafting sub-section.')), []);
    assert.deepEqual(marked(p('A synced\nsection, then a section.')), [
      ['synced-section', 'synced\nsection'],
      ['section', 'section'],
    ]);
  });

  it('never marks a word that is listed with mark: false', () => {
    assert.deepEqual(marked(p('A new look.')), []);
  });

  it('leaves headings, buttons, links, copy, quotes, ticks and table heads alone', () => {
    assert.deepEqual(
      marked(
        { kind: 'h', text: 'Draft' },
        p('Press `Draft`, or [a draft](guide:a).'),
        { kind: 'copy', text: 'draft' },
        { kind: 'quote', text: 'draft' },
        { kind: 'checklist', items: ['draft'] },
        { kind: 'path', items: ['Draft'] },
        { kind: 'callout', title: 'Draft', text: 'Nothing.' },
        { kind: 'fold', title: 'Draft', body: [] },
        { kind: 'table', head: ['Draft'], rows: [['Nothing']] },
      ),
      [],
    );
  });

  it('looks in steps, lists, callouts, tables and fold-outs, and keeps the marks round them', () => {
    const one = (b: KitGuideBlock) => marked(b).length;
    assert.equal(one({ kind: 'steps', items: [{ text: 'Go.', see: 'A draft.' }] }), 1);
    assert.equal(one({ kind: 'steps', items: ['Make a draft.'] }), 1);
    assert.equal(one({ kind: 'bullets', items: ['A draft'] }), 1);
    assert.equal(one({ kind: 'callout', text: 'A draft' }), 1);
    assert.equal(one({ kind: 'table', head: ['x'], rows: [['A draft']] }), 1);
    assert.equal(one({ kind: 'fold', title: 'x', body: [p('A draft')] }), 1);
    const { body } = markGuide({ body: [p('A **draft** and `Publish`.')] }, glossaryMatcher(terms));
    const text = termPieces(blockTexts(body[0])[0]).map((x) => x.text);
    assert.equal(text.join(''), 'A **draft** and `Publish`.');
  });

  it('marks a word again on the page after a fold-out, which most people leave shut', () => {
    const fold: KitGuideBlock = { kind: 'fold', title: 'x', body: [p('A draft, a draft')] };
    assert.equal(marked(fold, p('A draft')).length, 2);
    assert.equal(marked(p('A draft'), fold).length, 1);
    assert.equal(markGuide({ body: [fold, p('A draft')] }, glossaryMatcher(terms)).words.length, 1);
  });

  it('says which words it marked, for the printed list, and leaves the guide as it was', () => {
    const body = [p('A section in a draft.')];
    const before = JSON.stringify(body);
    const { words } = markGuide({ body }, glossaryMatcher(terms));
    assert.deepEqual(
      words.map((w) => w.word),
      ['Section', 'Draft'],
    );
    assert.equal(JSON.stringify(body), before);
    assert.deepEqual(markGuide({ body }, glossaryMatcher([])).words, []);
  });
});

describe('looking a word up', () => {
  it('finds names and other spellings first, then meanings', () => {
    const { named, meant } = searchGlossary(terms, 'url');
    assert.deepEqual([named.map((t) => t.word), meant.length], [['Web address'], 0]);
    assert.deepEqual(
      searchGlossary(terms, 'everywhere').meant.map((t) => t.word),
      ['Synced section'],
    );
    assert.deepEqual(searchGlossary(terms, ' '), { named: [], meant: [] });
    assert.ok(isWordSearch(terms[0], 'Drafts'));
    assert.ok(!isWordSearch(terms[0], 'publish a draft'));
  });

  it('groups by first letter', () => {
    assert.deepEqual(
      byLetter(terms).map((g) => [g.letter, g.terms.length]),
      [
        ['D', 1],
        ['L', 1],
        ['S', 2],
        ['W', 1],
      ],
    );
  });
});

describe('what is wrong with a list', () => {
  it('names repeats, empty meanings, marks and dead links', () => {
    const wrong = glossaryProblems(
      [
        { word: 'One', means: '' },
        { word: 'Two', means: 'Press `Two`.', also: ['one'] },
        { word: 'Three', means: 'x'.repeat(300), guide: 'nowhere' },
        { word: 'Four', means: 'Fine.', guide: 'a#Nothing' },
        { word: 'Five', means: 'Fine.', guide: 'old-a' },
      ],
      GUIDES,
    );
    assert.equal(wrong.length, 6, wrong.join('\n'));
  });
});

describe("this site's glossary", () => {
  it('has no repeated word, empty meaning or link to a guide that is gone', () => {
    assert.deepEqual(glossaryProblems(GLOSSARY, guides), []);
    assert.deepEqual(glossaryProblems(STUDIO_GLOSSARY), []);
  });

  it('leaves out only words that are shared', () => {
    const shared = STUDIO_GLOSSARY.map((e) => e.word.toLowerCase());
    for (const w of GLOSSARY_LEAVE_OUT)
      assert.ok(shared.includes(w.trim().toLowerCase()), `"${w}" is not a shared word`);
  });

  it('keeps its address, and every link to a word finds one', () => {
    const all = resolveGlossary(STUDIO_GLOSSARY, GLOSSARY, GLOSSARY_LEAVE_OUT, guides);
    for (const g of guides) {
      assert.ok(
        g.slug !== GLOSSARY_SLUG && !g.was?.includes(GLOSSARY_SLUG),
        `"${g.slug}" uses the glossary's address. Move its words to src/sanity/guides/glossary.ts`,
      );
      for (const href of guideLinks(g)) {
        const to = parseGuideLink(href);
        if (to?.to !== 'guide' || to.slug !== GLOSSARY_SLUG || !to.section) continue;
        assert.ok(
          all.some((t) => isSection(to.section, t.word)),
          `${g.slug} links to the word "${to.section}", which is not in the glossary`,
        );
      }
    }
  });
});
