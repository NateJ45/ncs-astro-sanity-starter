// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Tests for the shortcuts list and the "?" rule (node --test).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SHORTCUT_GROUPS,
  isMacPlatform,
  shortcutChips,
  shortcutSpoken,
  shouldOpenOnKey,
} from './studio-shortcuts.ts';

const press = (over: Partial<Parameters<typeof shouldOpenOnKey>[0]> = {}) => ({
  key: '?',
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...over,
});

test('groups are General then Editing, each with rows that have keys', () => {
  assert.deepEqual(
    SHORTCUT_GROUPS.map((g) => g.title),
    ['General', 'Editing'],
  );
  for (const g of SHORTCUT_GROUPS) for (const s of g.items) assert.ok(s.label && s.keys.length);
});

test('Windows shows Ctrl, a Mac shows the command symbol', () => {
  assert.deepEqual(shortcutChips(['Mod', 'K'], false), ['Ctrl', 'K']);
  assert.deepEqual(shortcutChips(['Mod', 'K'], true), ['⌘', 'K']);
  assert.deepEqual(shortcutChips(['Mod', 'Shift', 'Z'], true), ['⌘', '⇧', 'Z']);
});

test('Publish keeps the real Control key on a Mac', () => {
  assert.deepEqual(shortcutChips(['Ctrl', 'Alt', 'P'], true), ['⌃', '⌥', 'P']);
  assert.deepEqual(shortcutChips(['Ctrl', 'Alt', 'P'], false), ['Ctrl', 'Alt', 'P']);
});

test('spoken form', () => {
  assert.equal(shortcutSpoken(['Mod', '\\'], false), 'Control plus backslash');
  assert.equal(shortcutSpoken(['Mod', 'K'], true), 'Command plus K');
});

test('Mac detection', () => {
  assert.ok(isMacPlatform('MacIntel'));
  assert.ok(!isMacPlatform('Win32'));
});

test('? opens the sheet except while typing', () => {
  assert.ok(shouldOpenOnKey(press(), { tagName: 'DIV' }));
  assert.ok(shouldOpenOnKey(press(), null));
  assert.ok(!shouldOpenOnKey(press(), { tagName: 'INPUT' }));
  assert.ok(!shouldOpenOnKey(press(), { tagName: 'TEXTAREA' }));
  assert.ok(!shouldOpenOnKey(press(), { tagName: 'DIV', isContentEditable: true }));
  assert.ok(!shouldOpenOnKey(press(), { tagName: 'DIV', getAttribute: () => 'true' }));
  assert.ok(shouldOpenOnKey(press({ key: '/', shiftKey: true }), { tagName: 'DIV' }));
  assert.ok(!shouldOpenOnKey(press({ key: '/' }), { tagName: 'DIV' }));
  assert.ok(!shouldOpenOnKey(press({ ctrlKey: true }), { tagName: 'DIV' }));
});
