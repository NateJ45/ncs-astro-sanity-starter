// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { deskModel, type DeskItem } from './studio-desk-nav.ts';
import { contentPlaces, folderSections, newTypes, placeFor } from './studio-places.ts';

const list = (id: string, title = id): DeskItem => ({
  id,
  title,
  type: id,
  kind: 'list',
  table: true,
});
const doc = (id: string): DeskItem => ({ id, title: id, type: id, kind: 'document' });
const DESK: DeskItem[] = [
  doc('siteSettings'),
  {
    id: 'pages',
    title: 'Pages',
    kind: 'folder',
    items: [doc('homePage'), doc('aboutPage'), list('page', 'Custom pages (build your own)')],
  },
  {
    id: 'journal',
    title: 'Journal',
    kind: 'folder',
    items: [list('journalEntry', 'Posts'), list('journalCategory', 'Categories')],
  },
  list('photo', 'Photos'),
];
const model = deskModel(DESK);

describe('places', () => {
  it('lists every folder with a table, and top-level tables', () => {
    const got = contentPlaces(model);
    assert.deepEqual(
      got.map((p) => [p.pane, p.open, p.type]),
      [
        ['pages', 'pages;page', 'page'],
        ['journal', 'journal;journalEntry', 'journalEntry'],
        ['photo', 'photo', 'photo'],
      ],
    );
  });
  it("takes the site's own list, names and order, and skips what the desk does not have", () => {
    const got = contentPlaces(model, [
      { pane: 'journal;journalCategory', title: 'Topics' },
      { pane: 'gone' },
      { pane: 'pages' },
    ]);
    assert.deepEqual(
      got.map((p) => p.title),
      ['Topics', 'Pages'],
    );
  });
  it('matches an address to the deepest place', () => {
    const places = contentPlaces(model, [{ pane: 'journal' }, { pane: 'journal;journalCategory' }]);
    assert.equal(placeFor(['journal', 'journalCategory', 'x'], places)?.pane, places[1].pane);
    assert.equal(placeFor(['journal', 'journalEntry'], places)?.pane, 'journal');
    assert.equal(placeFor(['nope'], places), undefined);
  });
  it('offers main lists in New, not categories', () => {
    assert.deepEqual(newTypes(model), ['page', 'journalEntry', 'photo']);
  });
  it('puts the single documents of a folder under one button', () => {
    const rows = folderSections(DESK[1], ['pages'], 'page');
    assert.equal(rows.length, 2);
    assert.ok('current' in rows[0] && rows[0].current);
    assert.equal(rows[1].label, 'Built-in pages');
  });
});
