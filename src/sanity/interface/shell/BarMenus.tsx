// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care (what New makes is set in the site's config)
// =============================================================================
// The top bar's right side: a "New" button and the account menu
// =============================================================================
// Modelled on the top bars in Wix, Notion and Plane: one solid "New" button that
// opens a short menu of the things this site adds to most (from its desk, or
// content.newItems in its config), each through Sanity's own create intent, so
// templates and initial values apply; and the person's avatar: their name and role, the
// Site Guide, Keyboard shortcuts, View the website, the light or dark choice, Manage project (administrators)
// and Sign out.
//
// These replace Sanity's own + button and avatar menu, which the shell hides
// (shell.css.ts). Sanity's Drafts, Tasks, presence and help icons stay.
// On a phone the New button is a round + (same menu) and the avatar stays.
//
// The notification bell (NotificationBell.tsx) is re-exported from here so the bar imports all
// three right-hand controls from one place.
//
// Sign out calls the workspace's own auth store (`useWorkspace().auth.logout`),
// the same call Sanity's avatar menu makes, so the session ends on the server too.
// Menus are @sanity/ui's MenuButton: arrow keys, Escape and focus return built in.
// =============================================================================

import { useCallback, useId, type ComponentType } from 'react';
import { useCurrentUser, useSchema, useWorkspace } from 'sanity';
import { useMediaIndex } from '@sanity/ui';
import { Menu, MenuButton, MenuDivider, MenuItem } from '@sanity/ui/menu';
import { AddIcon } from '@sanity/icons/Add';
import { EarthGlobeIcon } from '@sanity/icons/EarthGlobe';
import { HelpCircleIcon } from '@sanity/icons/HelpCircle';
import { LeaveIcon } from '@sanity/icons/Leave';
import { ChevronDownIcon } from '@sanity/icons/ChevronDown';
import { ControlsIcon } from '@sanity/icons/Controls';
import { CheckmarkIcon } from '@sanity/icons/Checkmark';
import { CogIcon } from '@sanity/icons/Cog';
import { DesktopIcon } from '@sanity/icons/Desktop';
import { MoonIcon } from '@sanity/icons/Moon';
import { SunIcon } from '@sanity/icons/Sun';
import { useColorSchemeInternalValue, useColorSchemeSetValue } from '../internals';
import { useStudioLink } from '../../kit/shared';
import { ui, type NewItemConfig } from '../../../lib/studio-interface';
import type { StudioTarget } from '../../../lib/studio-kit';
import { getDeskModel } from '../../../lib/studio-desk-nav';
import { newTypes } from '../../../lib/studio-places';
import { collectionFor } from '../collections/defs';
import { deskTypeIcon } from './deskIcons';
import { useStartLink } from './StartFrom';
import { openShortcuts } from './ShortcutsSheet';

// The bell sits beside New and the avatar (NotificationBell.tsx has the rules and the reads).
export { NotificationBell } from './NotificationBell';

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export interface NewItem {
  /** The document type it makes; null when the row opens somewhere else. */
  type: string | null;
  to: StudioTarget;
  /** What a person calls one: "post". */
  one: string;
  label: string;
  Icon: ComponentType;
}

/** What "New" makes: the site's own list, else the types its desk lists. Missing types are skipped. */
export function useNewItems(): NewItem[] {
  const schema = useSchema();
  const own: NewItemConfig[] =
    ui().content?.newItems ??
    newTypes(getDeskModel(), 6, ui().content?.hiddenTypes).map((type) => ({ type }));
  return own.flatMap((item): NewItem[] => {
    if ('to' in item) {
      const { title, to, icon } = item;
      return [{ type: null, to, one: title.toLowerCase(), label: title, Icon: icon ?? AddIcon }];
    }
    const def = collectionFor(schema, item.type);
    if (!def || def.readOnly) return [];
    return [
      {
        type: item.type,
        to: { create: item.type },
        one: item.title?.toLowerCase() ?? def.one,
        label: item.title ?? capital(def.one),
        Icon: item.icon ?? (deskTypeIcon(item.type) as ComponentType),
      },
    ];
  });
}

// No constrainSize: with it Sanity UI wrote max-height: 0 on these two menus on the live Studio
//, so they opened with nothing showing. Both are short lists that never need a limit.
const POPOVER = { portal: true, placement: 'bottom-end' } as const;

export function NewMenu({ compact }: { compact?: boolean }) {
  const linkTo = useStartLink();
  const id = useId();
  const items = useNewItems();
  if (items.length === 0) return null;
  return (
    <MenuButton
      id={`ash-new-${id}`}
      popover={POPOVER}
      button={
        compact ? (
          <button
            type="button"
            className="ash-new ash-new--round"
            aria-label="New"
            data-tour="shell-new"
          >
            <AddIcon aria-hidden />
          </button>
        ) : (
          <button type="button" className="ash-new" data-tour="shell-new">
            <AddIcon aria-hidden />
            <span>New</span>
            <ChevronDownIcon aria-hidden className="ash-new__chev" />
          </button>
        )
      }
      menu={
        <Menu aria-label="Make something new" style={{ minWidth: 200 }}>
          {items.map(({ to, label, Icon }) => {
            const link = linkTo(to);
            return (
              <MenuItem
                key={label}
                as="a"
                href={link.href}
                onClick={link.onClick}
                icon={Icon}
                text={label}
              />
            );
          })}
        </Menu>
      }
    />
  );
}

/** "Sam Rivers" -> "SR"; one name -> its first letter. */
function initials(name: string | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

const SCHEMES = [
  { name: 'system', label: 'Same as this device', icon: DesktopIcon },
  { name: 'light', label: 'Light', icon: SunIcon },
  { name: 'dark', label: 'Dark', icon: MoonIcon },
] as const;

export function AccountMenu() {
  const user = useCurrentUser();
  const { auth, tools, projectId } = useWorkspace();
  const setScheme = useColorSchemeSetValue();
  const scheme = useColorSchemeInternalValue();
  const admin = user?.roles?.some((r) => r.name === 'administrator');
  const linkTo = useStudioLink();
  const id = useId();
  const guide = tools.some((t) => t.name === 'site-guide') ? linkTo({ tool: 'site-guide' }) : null;
  const role = user?.roles?.map((r) => r.title || r.name).join(', ');
  // A phone has no keyboard, and its shortcuts sheet is switched off, so the row would do nothing there.
  const wide = useMediaIndex() >= 3;
  const signOut = useCallback(() => {
    void auth.logout?.();
  }, [auth]);
  if (!user) return null;
  return (
    <MenuButton
      id={`ash-account-${id}`}
      popover={POPOVER}
      button={
        <button
          type="button"
          className="ash-avatar"
          data-tour="shell-account"
          aria-label={`Your account: ${user.name ?? 'signed in'}`}
          title={user.name ?? undefined}
        >
          {user.profileImage ? (
            <img src={user.profileImage} alt="" referrerPolicy="no-referrer" />
          ) : (
            <span aria-hidden>{initials(user.name)}</span>
          )}
        </button>
      }
      menu={
        <Menu aria-label="Your account" style={{ minWidth: 240 }}>
          <div className="ash-who">
            <span className="ash-who__name">{user.name}</span>
            {role ? <span className="ash-who__role">{role}</span> : null}
          </div>
          <MenuDivider />
          {guide ? (
            <MenuItem
              as="a"
              href={guide.href}
              onClick={guide.onClick}
              icon={HelpCircleIcon}
              text="Site Guide"
            />
          ) : null}
          {wide ? (
            <MenuItem
              icon={ControlsIcon}
              text="Keyboard shortcuts"
              hotkeys={['?']}
              onClick={openShortcuts}
            />
          ) : null}
          <MenuItem
            as="a"
            href={typeof window === 'undefined' ? '/' : `${window.location.origin}/`}
            target="_blank"
            rel="noopener"
            icon={EarthGlobeIcon}
            text="View the website"
          />
          {admin ? (
            <MenuItem
              as="a"
              href={`https://www.sanity.io/manage/project/${projectId}`}
              target="_blank"
              rel="noopener"
              icon={CogIcon}
              text="Manage project"
            />
          ) : null}
          {setScheme ? (
            <>
              <MenuDivider />
              <p className="ash-who__role" style={{ margin: 0, padding: '6px 12px 2px' }}>
                Appearance
              </p>
              {SCHEMES.map((s) => (
                <MenuItem
                  key={s.name}
                  icon={s.icon}
                  text={s.label}
                  pressed={scheme === s.name}
                  iconRight={scheme === s.name ? CheckmarkIcon : undefined}
                  onClick={() => setScheme(s.name)}
                />
              ))}
            </>
          ) : null}
          {auth.logout ? (
            <>
              <MenuDivider />
              <MenuItem icon={LeaveIcon} text="Sign out" tone="critical" onClick={signOut} />
            </>
          ) : null}
        </Menu>
      }
    />
  );
}
