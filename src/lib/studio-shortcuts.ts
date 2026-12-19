// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// The Studio's keyboard shortcuts sheet: the list (2026-12-12)
// =============================================================================
// One place for the shortcuts the sheet (src/sanity/interface/shell/ShortcutsSheet.tsx) shows.
// List only keys that really work: Ctrl K and Ctrl \ are the shell's own
// (CommandPalette.tsx, Shell.tsx); Ctrl Alt P is Sanity's own Publish
// (structureTool, `shortcut: "Ctrl+Alt+P"`); Undo and Redo are the text editor's own
// and work while writing in a text box. "Mod" is Ctrl on Windows and Command on a Mac;
// "Ctrl" stays Ctrl on both (Sanity's Publish uses the real Control key on a Mac).
// =============================================================================

export type ShortcutKey = 'Mod' | 'Ctrl' | 'Alt' | 'Shift' | (string & {});

export interface Shortcut {
  label: string;
  /** A short second line, when the label alone is not enough. */
  hint?: string;
  keys: ShortcutKey[];
}

export interface ShortcutGroup {
  title: string;
  items: Shortcut[];
}

export const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: 'General',
    items: [
      { label: 'Search and jump', keys: ['Mod', 'K'] },
      { label: 'Collapse menu', hint: 'On a computer screen', keys: ['Mod', '\\'] },
      { label: 'This sheet', keys: ['?'] },
    ],
  },
  {
    title: 'Editing',
    items: [
      { label: 'Publish', hint: 'With a document open', keys: ['Ctrl', 'Alt', 'P'] },
      { label: 'Undo', hint: 'While writing in a text box', keys: ['Mod', 'Z'] },
      { label: 'Redo', hint: 'While writing in a text box', keys: ['Mod', 'Shift', 'Z'] },
    ],
  },
];

/** True on a Mac, iPhone or iPad (the same test the collapse button uses). */
export function isMacPlatform(platform: string): boolean {
  return /Mac|iPhone|iPad/.test(platform);
}

/** What one key chip says on this computer. */
export function keyLabel(key: ShortcutKey, mac: boolean): string {
  if (key === 'Mod') return mac ? '⌘' : 'Ctrl';
  if (key === 'Ctrl') return mac ? '⌃' : 'Ctrl';
  if (key === 'Alt') return mac ? '⌥' : 'Alt';
  if (key === 'Shift') return mac ? '⇧' : 'Shift';
  return key;
}

/** The chips for one shortcut. */
export function shortcutChips(keys: ShortcutKey[], mac: boolean): string[] {
  return keys.map((k) => keyLabel(k, mac));
}

/** Reads aloud: "Control plus Alt plus P". */
export function shortcutSpoken(keys: ShortcutKey[], mac: boolean): string {
  const say = (k: ShortcutKey) =>
    k === 'Mod'
      ? mac
        ? 'Command'
        : 'Control'
      : k === 'Ctrl'
        ? 'Control'
        : k === '\\'
          ? 'backslash'
          : k === '?'
            ? 'question mark'
            : k === 'Alt' && mac
              ? 'Option'
              : k;
  return keys.map(say).join(' plus ');
}

/**
 * Should a "?" press open the sheet? Not while typing, not with Ctrl, Cmd or Alt held,
 * and not when something already handled the key.
 */
export function shouldOpenOnKey(
  e: {
    key: string;
    ctrlKey: boolean;
    metaKey: boolean;
    altKey: boolean;
    shiftKey?: boolean;
    defaultPrevented?: boolean;
    isComposing?: boolean;
  },
  target: {
    tagName?: string;
    isContentEditable?: boolean;
    getAttribute?: (n: string) => string | null;
  } | null,
): boolean {
  // "?" itself, or Shift+/ reported as a slash (some keyboards and test tools do).
  const isQuestion = e.key === '?' || (e.key === '/' && e.shiftKey === true);
  if (!isQuestion || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || e.isComposing)
    return false;
  return !isTypingTarget(target);
}

export function isTypingTarget(
  t: {
    tagName?: string;
    isContentEditable?: boolean;
    getAttribute?: (n: string) => string | null;
  } | null,
): boolean {
  if (!t) return false;
  const tag = (t.tagName ?? '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (t.isContentEditable) return true;
  const ce = t.getAttribute?.('contenteditable');
  return ce === '' || ce === 'true' || ce === 'plaintext-only';
}
