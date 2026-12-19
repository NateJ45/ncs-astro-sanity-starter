// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// preview-menu - "Add to menu" in the Live preview's page list (PORTS.md card 242)
// =============================================================================
// A new page is invisible until something links to it, and the page list is where
// people look for it. This is the pure half: is a page in the top menu, and can it
// be put there from here? PreviewNavigator.tsx draws the mark and does the writing.
//
// Two ways a site can put a page in its menu (studioInterface.config.ts preview.menu):
//   'list'    the default: an entry in Site settings' `navItems`, pointing at the page.
//   'switch'  the page's own "Show in the top menu" switch (`addToMainNav`). Only for a site
//             whose Header reads the switch; a list entry still counts as "in the menu".
//   false     no menu controls here.
//
// In 'list' mode an EMPTY list means the built-in menu, and one entry would replace all of
// it, so adding is refused until somebody has made a menu in Site settings.
// =============================================================================

export type PreviewMenuMode = 'list' | 'switch';

/** Site settings, as the page list reads it: both twins, raw. */
export interface RawMenuSettings {
  _id: string;
  navItems?:
    | {
        _key?: string;
        internalPage?: { _ref?: string };
        /** A typed address, "/about". */
        href?: string;
        links?: { _key?: string; internalPage?: { _ref?: string }; href?: string }[] | null;
      }[]
    | null;
}

export interface TopMenu {
  /** How many items the menu holds. */
  count: number;
  /**
   * The entries that point at a page, ready for `unset`, by its id (a picked page) or by its
   * address (a typed one, as bareAddress() writes it).
   */
  paths: Map<string, string[]>;
}

/** "/about/#team" as "/about", or null for another website or no address at all. */
export function bareAddress(href: unknown): string | null {
  if (typeof href !== 'string' || !/^\/(?!\/)/.test(href.trim())) return null;
  return href.trim().split(/[?#]/)[0].replace(/\/+$/, '') || '/';
}

/** Every menu entry that leads to this page, picked or typed. */
export function menuPaths(menu: TopMenu, page: { id: string; address?: string }): string[] {
  const address = bareAddress(page.address);
  return [...(menu.paths.get(page.id) ?? []), ...((address && menu.paths.get(address)) || [])];
}

/** The top menu as the editor last left it: the draft when there is one. */
export function readTopMenu(settings: RawMenuSettings[]): TopMenu {
  const s = settings.find((d) => d._id.startsWith('drafts.')) ?? settings[0];
  const items = s?.navItems ?? [];
  const paths = new Map<string, string[]>();
  const add = (ref: string | undefined, path: string) => {
    if (ref) paths.set(ref, [...(paths.get(ref) ?? []), path]);
  };
  // A picked page wins over an address left behind in the other box.
  const target = (l: { internalPage?: { _ref?: string }; href?: string }) =>
    l.internalPage?._ref ?? bareAddress(l.href) ?? undefined;
  for (const item of items) {
    if (!item?._key) continue;
    const at = `navItems[_key=="${item._key}"]`;
    add(target(item), at);
    for (const l of item.links ?? []) {
      if (l?._key) add(target(l), `${at}.links[_key=="${l._key}"]`);
    }
  }
  return { count: items.length, paths };
}

export interface MenuControl {
  inMenu: boolean;
  /** Why "Add to menu" cannot be pressed, in the editor's words. */
  blocked?: string;
}

export function menuControl(
  mode: PreviewMenuMode,
  menu: TopMenu,
  page: { id: string; switchedOn: boolean; address?: string },
  max: number,
): MenuControl {
  const listed = menuPaths(menu, page).length > 0;
  if (mode === 'switch') return { inMenu: listed || page.switchedOn };
  if (listed) return { inMenu: true };
  if (menu.count === 0)
    return {
      inMenu: false,
      blocked: 'The website is using its built-in menu. Make your own in Site settings first.',
    };
  if (menu.count >= max)
    return {
      inMenu: false,
      blocked: `The menu is full (${max} items). Take something out of it first.`,
    };
  return { inMenu: false };
}
