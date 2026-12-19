// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bulkChoices,
  canTrashType,
  countNoun,
  doneText,
  headerCheck,
  needsTrashConfirm,
  pruneSelection,
  publishable,
  selectedRows,
  toggleAll,
  toggleId,
  trashConfirmText,
} from './studio-bulk.ts';
import type { CollectionRow } from './studio-collections.ts';

const row = (id: string, state: CollectionRow['state']): CollectionRow => ({
  id,
  title: id,
  address: null,
  thumb: null,
  state,
  upcoming: true,
  date: null,
  dateText: '',
  extra: '',
  updatedAt: null,
  updatedText: '',
});
const rows = [row('a', 'live'), row('b', 'draft'), row('c', 'changes'), row('d', 'scheduled')];
const ids = rows.map((r) => r.id);

test('toggleId adds and removes without touching the old set', () => {
  const one = toggleId(new Set(), 'a');
  assert.deepEqual([...one], ['a']);
  assert.deepEqual([...toggleId(one, 'a')], []);
  assert.deepEqual([...one], ['a']);
});

test('header checkbox: none, some, all, and none when nothing is on screen', () => {
  assert.equal(headerCheck(ids, new Set()), 'none');
  assert.equal(headerCheck(ids, new Set(['a'])), 'some');
  assert.equal(headerCheck(ids, new Set(ids)), 'all');
  assert.equal(headerCheck([], new Set(['a'])), 'none');
});

test('clicking the header selects all visible, then clears when all are ticked', () => {
  assert.deepEqual([...toggleAll(ids, new Set(['a']))], ids);
  assert.equal(toggleAll(ids, new Set(ids)).size, 0);
});

test('pruneSelection drops ticks on rows that left the screen', () => {
  const sel = new Set(['a', 'b']);
  assert.deepEqual([...pruneSelection(sel, ['b', 'c'])], ['b']);
  assert.equal(pruneSelection(sel, ['a', 'b', 'c']), sel);
});

test('Publish applies to drafts and changes, not live or scheduled rows', () => {
  assert.deepEqual(
    publishable(rows).map((r) => r.id),
    ['b', 'c'],
  );
});

test('Move to Trash applies only to trashTypes', () => {
  const trash = { post: 'Post' };
  assert.equal(canTrashType('post', trash), true);
  assert.equal(canTrashType('page', trash), false);
  assert.equal(canTrashType('toString', trash), false);
  const picked = selectedRows(rows, new Set(['a', 'b']));
  assert.deepEqual(bulkChoices(picked, 'post', trash), { publish: 1, trash: 2 });
  assert.deepEqual(bulkChoices(picked, 'page', trash), { publish: 1, trash: 0 });
  assert.deepEqual(bulkChoices(selectedRows(rows, new Set(['a'])), 'post', trash), {
    publish: 0,
    trash: 1,
  });
});

test('words: counts, toast titles and the confirm sentence', () => {
  assert.equal(countNoun(1, 'posts'), '1 post');
  assert.equal(countNoun(3, 'posts'), '3 posts');
  assert.equal(countNoun(1, 'series'), '1 series');
  assert.equal(countNoun(1, 'people'), '1 people');
  assert.equal(countNoun(1, 'categories'), '1 category');
  assert.equal(countNoun(2, 'short links'), '2 short links');
  assert.equal(doneText(3, 'posts', 'published'), '3 posts published');
  assert.equal(doneText(1, 'posts', 'moved to Trash'), '1 post moved to Trash');
  assert.match(trashConfirmText(2, 'notices'), /^Move 2 notices to Trash\?/);
  assert.equal(needsTrashConfirm(1), false);
  assert.equal(needsTrashConfirm(2), true);
});

test('blockingError: errors block, warnings and info do not', async () => {
  const { blockingError } = await import('./studio-bulk.ts');
  assert.equal(blockingError([]), null);
  assert.equal(blockingError([{ level: 'warning', message: 'Short title' }]), null);
  assert.equal(
    blockingError([
      { level: 'info', message: 'Note' },
      { level: 'error', message: 'Required' },
      { level: 'error', message: 'Second' },
    ]),
    'Required',
  );
});

test('heldBackText names the first item and counts the rest', async () => {
  const { heldBackText } = await import('./studio-bulk.ts');
  assert.equal(heldBackText([]), '');
  assert.equal(
    heldBackText([{ title: 'Spring', message: 'Required' }]),
    '"Spring" needs fixing first: Required. Open it to see what is missing.',
  );
  assert.equal(
    heldBackText([
      { title: '', message: 'Required' },
      { title: 'B', message: 'X' },
    ]),
    'One of them (and 1 more) needs fixing first: Required. Open it to see what is missing.',
  );
});

// --- The row "..." menu ---
import { isViewable, liveHref, rowMenuItems } from './studio-bulk.ts';

const addr = (state: CollectionRow['state'], address: string | null) => ({ state, address });
const ALL = { canPublish: true, canTrash: true, canView: true };

test('rowMenuItems: a live row with an address opens, views and trashes (no Publish)', () => {
  const items = rowMenuItems(addr('live', '/posts/a/'), ALL);
  assert.deepEqual(
    items.map((i) => i.action),
    ['open', 'view', 'trash'],
  );
});

test('rowMenuItems: changes waiting adds Publish, in the order Open, View, Publish, Trash', () => {
  const items = rowMenuItems(addr('changes', '/posts/a/'), ALL);
  assert.deepEqual(
    items.map((i) => i.action),
    ['open', 'view', 'publish', 'trash'],
  );
});

test('rowMenuItems: a draft has no website address to view but can be published', () => {
  const items = rowMenuItems(addr('draft', '/posts/a/'), ALL);
  assert.deepEqual(
    items.map((i) => i.action),
    ['open', 'publish', 'trash'],
  );
});

test('rowMenuItems: no address means no View, scheduled and ended rows never publish here', () => {
  assert.equal(
    rowMenuItems(addr('live', null), ALL).some((i) => i.action === 'view'),
    false,
  );
  for (const s of ['scheduled', 'ended', 'archived'] as const) {
    const items = rowMenuItems(addr(s, '/x/'), ALL);
    assert.equal(
      items.some((i) => i.action === 'publish'),
      false,
      s,
    );
  }
});

test('rowMenuItems: Trash only when the type allows it, last, critical, under a divider', () => {
  const none = rowMenuItems(addr('live', '/a/'), { ...ALL, canTrash: false });
  assert.equal(
    none.some((i) => i.action === 'trash'),
    false,
  );
  const last = rowMenuItems(addr('live', '/a/'), ALL).at(-1)!;
  assert.equal(last.action, 'trash');
  assert.equal(last.label, 'Move to Trash');
  assert.equal(last.critical, true);
  assert.equal(last.dividerBefore, true);
});

test('rowMenuItems: without publish rights or a site address those items are gone', () => {
  const items = rowMenuItems(addr('changes', '/a/'), {
    canPublish: false,
    canTrash: false,
    canView: false,
  });
  assert.deepEqual(
    items.map((i) => i.action),
    ['open'],
  );
});

test('isViewable and liveHref', () => {
  assert.equal(isViewable(addr('archivedPending', '/a/')), true);
  assert.equal(isViewable(addr('restorePending', '/a/')), false);
  assert.equal(liveHref('https://example.com/', '/posts/a/'), 'https://example.com/posts/a/');
  assert.equal(liveHref('https://x.org', 'a/'), 'https://x.org/a/');
});
