// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Gate on the Studio's Help & Guide content.
//
// The guides are prose, so nothing else can check them. These are the mistakes
// that would ship silently: a guide filed under a category the desk does not
// render (it would simply vanish from the menu), two guides sharing a slug (the
// second would never open, because the pane id collides), a "See also" or a link in
// a sentence pointing at a guide or heading that no longer exists (card 242), and an em-dash, which this project bans in
// anything a visitor or an editor reads.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { guides, GUIDE_CATEGORIES, GUIDE_FOR_FIELD } from '../sanity/guides/content.ts';
import { GLOSSARY_SLUG } from './guide-glossary.ts';
import {
  blocksOf,
  guideTexts,
  checkedOn,
  guideContents,
  guideLinks,
  isSection,
  parseGuideLink,
} from './guide-wiki.ts';
import { findGuide } from './studio-look.ts';

describe('Studio guides', () => {
  it('every guide has a unique slug', () => {
    const seen = new Set<string>();
    for (const g of guides) {
      assert.ok(!seen.has(g.slug), `duplicate slug: ${g.slug}`);
      seen.add(g.slug);
    }
    // An old address (card 242) may not be another guide's, or only one of them would open.
    for (const g of guides as { slug: string; was?: string[] }[])
      for (const old of g.was ?? []) {
        assert.ok(!seen.has(old), `${g.slug}: "${old}" already opens another guide`);
        seen.add(old);
      }
  });

  it('every guide sits in a category the desk renders', () => {
    for (const g of guides) {
      assert.ok(
        (GUIDE_CATEGORIES as readonly string[]).includes(g.category),
        `${g.slug} is filed under "${g.category}", which the desk does not list`,
      );
    }
  });

  it('every category has at least one guide', () => {
    // An empty category renders as a divider with nothing under it.
    for (const c of GUIDE_CATEGORIES) {
      assert.ok(
        guides.some((g) => g.category === c),
        `category "${c}" has no guides`,
      );
    }
  });

  it('every "See also" names a guide that exists', () => {
    for (const g of guides) {
      for (const b of blocksOf(g)) {
        if (b.kind !== 'seealso') continue;
        for (const ref of b.items)
          assert.ok(findGuide(guides, ref), `${g.slug} points at "${ref}", which is not a guide`);
      }
    }
  });

  it('every link in a sentence goes to a guide, and a heading, that exists', () => {
    for (const g of guides) {
      for (const href of guideLinks(g)) {
        const to = parseGuideLink(href);
        assert.ok(to, `${g.slug}: "${href}" is not a link this guide can open`);
        // The glossary's own words are checked by guide-glossary.test.ts (card 243).
        if (to.to !== 'guide' || to.slug === GLOSSARY_SLUG) continue;
        const target = findGuide(guides, to.slug);
        assert.ok(target, `${g.slug} links to "${to.slug}", which is not a guide`);
        if (to.section)
          assert.ok(
            guideContents(target).some((h) => isSection(to.section, h.text)),
            `${g.slug} links to "${to.section}", which is not a heading in ${to.slug}`,
          );
      }
    }
  });

  it('no two headings in a guide share an address, and a checked date is a date', () => {
    for (const g of guides) {
      const slugs = guideContents(g).map((h) => h.slug);
      assert.equal(new Set(slugs).size, slugs.length, `${g.slug} repeats a heading`);
      const checked = (g as { checked?: string }).checked;
      if (checked) assert.ok(checkedOn(checked), `${g.slug}: checked "${checked}" is not a date`);
    }
  });

  it('has no em-dashes anywhere in the prose', () => {
    for (const g of guides) {
      const text = [g.title, ...guideTexts(g)].join(' ');
      assert.ok(!text.includes('\u2014'), `${g.slug} contains an em-dash`);
    }
  });

  it('every guide has a lead and at least one block', () => {
    for (const g of guides) {
      assert.ok(g.lead.trim().length > 0, `${g.slug} has no lead`);
      assert.ok(g.body.length > 0, `${g.slug} has an empty body`);
      assert.ok(g.icon.trim().length > 0, `${g.slug} has no icon`);
    }
  });
});

describe('Field "How to" map (card 134)', () => {
  const links = [
    ...Object.entries(GUIDE_FOR_FIELD.fields ?? {}),
    ...Object.entries(GUIDE_FOR_FIELD.types ?? {}),
  ];
  it('names real guides and real headings', () => {
    for (const [key, link] of links) {
      const g = findGuide(guides, link.guide);
      assert.ok(g, `${key}: no guide "${link.guide}"`);
      if (!link.section) continue;
      const headings = guideContents(g).map((h) => h.text.trim());
      assert.ok(
        headings.includes(link.section.trim()),
        `${key}: "${link.section}" is not a heading in ${link.guide} (${headings.join(' / ')})`,
      );
    }
  });
  it('stays small: a chip on every field would be noise', () => {
    assert.ok(links.length <= 16, `${links.length} mapped fields; keep it to the obvious ones`);
  });
});
