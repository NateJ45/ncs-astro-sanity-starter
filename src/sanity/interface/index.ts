// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// The Studio interface, as the pieces sanity.config.ts needs (PORTS.md card 241)
// =============================================================================
// One call, made once, BEFORE defineConfig:
//
//   const studio = studioInterface(studioInterfaceConfig, { kit: kitConfig, desk: deskStructure,
//     theme: studioTheme, singletons: [...], navbar: StudioWordmarkNavbar, navigator: PreviewNavigator });
//
// Each piece then goes where its comment says. With `enabled: false` every piece hands back what
// it was given, so the Studio is exactly the one it was before. With `editor.enabled: false`
// (the switch for a Sanity release that breaks the custom editor) the menu, Home, the tables and
// the bar stay, and documents open in Sanity's own plain editor.
//
// Guide, with the full sanity.config.ts: docs/agent/studio-interface.md.
// =============================================================================
import type { ComponentType } from 'react';
import type { DocumentActionComponent, NavbarProps, PluginOptions } from 'sanity';
import type { RootTheme, ThemeFont } from '@sanity/ui/theme';
import {
  editorOn,
  interfaceOn,
  mergeInterface,
  sectionEditorOn,
  setInterface,
  ui,
  type StudioInterfaceConfig,
} from '../../lib/studio-interface';
import type { KitConfig } from '../kit/types';
import { PUBLISH_PANEL_NAME } from '../kit/PublishPanel';
import { studioDeskFocus } from './desk/deskFocus';
import { interfaceDesk, type DeskResolver } from './desk/readDesk';
import {
  isMoveToTrash,
  withoutShortcut,
  withPublishStatus,
  withUndoUnpublish,
} from './editor/actionWrappers';
import { studioEditorLayout } from './editor';
import { makeTakeOffAction } from './editor/takeOffAction';
import { makeMoveToTrash } from './editor/trashAction';
import { LOOKS } from './looks';
import { PreviewNavigator } from './preview/PreviewNavigator';
import { PreviewToolbar } from './preview/PreviewToolbar';
import { readyToPublish } from './ready';
import { withReadyNote } from './ready/ReadyPanel';
import { sectionEditor, withSectionEditor } from './sectionEditor';
import { studioSectionList } from './sectionPicker';
import { withSectionLists } from './sectionPicker/withSectionLists';
import { interfaceShell, makeShellNavbar } from './shell/Shell';
import { keepOutOfRecent } from './shell/shellData';
import { setPlaceholder } from '../../lib/studio-ready';
import { recentEditsIgnore } from '../../lib/studio-signin';

export interface StudioInterfaceParts {
  kit: KitConfig;
  /** The site's desk (src/sanity/structure.ts). */
  desk: DeskResolver;
  theme: RootTheme;
  /** One-of-a-kind types: they never get "Take off the website". */
  singletons: Iterable<string>;
  /** The bar and the preview's page list to use when the interface is off. */
  navbar: ComponentType<NavbarProps>;
  navigator: ComponentType;
  /** The site's own Archive action and what stands in for it (see archiveAction.tsx). */
  archive?: { from: DocumentActionComponent; to: DocumentActionComponent };
}

/** Text and labels a step larger everywhere (`type.scale`), for a site whose editors asked. */
function withLargerText(theme: RootTheme, scale = 1): RootTheme {
  if (scale === 1) return theme;
  const grow = (font: ThemeFont): ThemeFont => ({
    ...font,
    sizes: font.sizes.map((s) => ({
      ...s,
      fontSize: Math.round(s.fontSize * scale),
      lineHeight: Math.round(s.lineHeight * scale),
      iconSize: Math.round(s.iconSize * scale),
      ascenderHeight: Math.round(s.ascenderHeight * scale),
      descenderHeight: Math.round(s.descenderHeight * scale),
    })),
  });
  const fonts = { ...theme.fonts, text: grow(theme.fonts.text), label: grow(theme.fonts.label) };
  return { ...theme, fonts, ...(theme.v2 ? { v2: { ...theme.v2, font: fonts } } : null) };
}

/**
 * `?studio-look=ledger` on this computer only, to look at another arrangement; `off` and
 * `stock-editor` show what the two switches leave behind.
 */
function localLook(): StudioInterfaceConfig | undefined {
  if (typeof window === 'undefined') return undefined;
  const { hostname, search } = window.location;
  if (hostname !== 'localhost' && hostname !== '127.0.0.1') return undefined;
  const name = new URLSearchParams(search).get('studio-look') ?? '';
  if (name === 'off') return { enabled: false };
  if (name === 'stock-editor') return { editor: { enabled: false } };
  return (LOOKS as Record<string, StudioInterfaceConfig>)[name];
}

export function studioInterface(config: StudioInterfaceConfig, parts: StudioInterfaceParts) {
  const look = localLook();
  setInterface(look ? mergeInterface(config, look) : config);
  const on = interfaceOn();
  const editor = editorOn();
  const theme = on ? withLargerText(parts.theme, ui().type?.scale) : parts.theme;

  // The wrapper below says "Updating the website...", so the kit's own note stays quiet.
  const kit: KitConfig = on
    ? { ...parts.kit, features: { ...parts.kit.features, publishNote: false } }
    : parts.kit;
  keepOutOfRecent(recentEditsIgnore(kit.checkup.ignoreTypes, kit.recentIgnoreTypes));
  setPlaceholder(ui().ready?.placeholder);
  const takeOff = makeTakeOffAction(new Set(parts.singletons));
  const toTrash = makeMoveToTrash(kit.trashTypes, kit.helper.name);

  return {
    /** `theme` */
    theme,
    /** `studio.components.navbar` */
    navbar: on ? makeShellNavbar(theme) : parts.navbar,
    /** Into `i18n.bundles`: plain names for the preview's tabs on a phone. */
    bundles: on
      ? [
          {
            locale: 'en-US',
            namespace: 'presentation' as const,
            resources: {
              'narrow-tabs.preview-tab.label': 'Page',
              'narrow-tabs.navigator-tab.label': 'Nav',
              'narrow-tabs.content-tab.label': 'Edit',
            },
          },
        ]
      : [],
    /** `structureTool({ structure })` */
    structure: interfaceDesk(parts.desk),
    /** Straight after `structureTool`, BEFORE `presentationTool`. */
    editorPlugins: (editor ? [studioEditorLayout()] : []) as PluginOptions[],
    /** `presentationTool({ components })` */
    preview: on
      ? {
          unstable_navigator: { component: PreviewNavigator, minWidth: 240, maxWidth: 340 },
          unstable_header: { component: PreviewToolbar },
        }
      : { unstable_navigator: { component: parts.navigator, minWidth: 160, maxWidth: 280 } },
    /** The kit's settings, for `ncsStudioKit()` and `ncsPeopleTool()`. */
    kit,
    /** Straight BEFORE `ncsStudioKit`. */
    beforeKit: [
      ...(on ? [readyToPublish()] : []),
      ...(editor ? [studioDeskFocus()] : []),
      ...(sectionEditorOn() ? [studioSectionList(), sectionEditor()] : []),
    ] as PluginOptions[],
    /** The LAST plugins, after `brandIcons()`: the shell has to see every tool. */
    last: (on ? [interfaceShell({ kit, desk: parts.desk })] : []) as PluginOptions[],
    /** Around the schema types, inside `withBrandPreviews()`. */
    types: <T>(types: T[]): T[] => withSectionLists(withSectionEditor(types)),
    /** `document.inspectors` */
    inspectors: <T extends { name: string; component: any }>(prev: T[]): T[] =>
      on ? prev.map((i) => (i.name === PUBLISH_PANEL_NAME ? withReadyNote(i) : i)) : prev,
    /** Around the finished list in `document.actions`. The same actions, in a safer order. */
    actions: (list: DocumentActionComponent[]): DocumentActionComponent[] => {
      if (!on) return list;
      const mapped = list.map((action) => {
        if (action.action === 'publish') return withPublishStatus(action);
        if (action.action === 'unpublish') return withUndoUnpublish(action);
        if (action.action === 'delete') return withoutShortcut(action);
        if (isMoveToTrash(action)) return toTrash;
        if (action === parts.archive?.from) return parts.archive.to;
        return action;
      });
      const last = (a: DocumentActionComponent) => a === toTrash || a.action === 'delete';
      const off = ui().editor?.takeOff === false ? [] : [takeOff];
      return [...mapped.filter((a) => !last(a)), ...off, ...mapped.filter(last)];
    },
  };
}
