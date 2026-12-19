// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Moving between Studio screens: the browser half
// =============================================================================
// Sanity's router answers a click at once (useSyncExternalStore), so React's own
// <ViewTransition> never sees a screen change. This uses the browser's View
// Transitions directly: <ScreenMotion> wraps the Studio, catches a plain click on any
// link that stays inside it, and presses that same link again inside a transition. The
// link's own handlers still do the work, so nothing about routing changes here.
//
//   data-morph        on the words inside a link that name the document (a table row's
//                     title). They grow into the bar's title.
//   data-morph-doc    the bar's title, which shows useOpeningTitle() until the document's
//                     own title has loaded, so the words have somewhere to land at once.
//   withMotion(go)    the same for a button or a menu that navigates in code.
//   usePlaces()       where this person last was in each tool (studio-motion.ts).
//
// Rules: 220ms at most, the old screen is held for at most MORPH_WAIT_MS while the
// bar's title changes, clicks are never blocked, and a browser without View
// Transitions or a person who asked for less motion gets the plain change.
// =============================================================================
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { useWorkspace } from 'sanity';
import { useRouter, useRouterState } from 'sanity/router';
import {
  rememberPlace,
  resumePath,
  studioPathOf,
  toolOfPath,
  type Places,
} from '../../../lib/studio-motion';
import { INK, MOTION } from './surface';

/** How long the old screen may wait for the bar's title before settling for a fade. */
const MORPH_WAIT_MS = 140;

export const SCREEN_MOTION_CSS = `
html[data-studio-move] [data-ui="ToolFrame"]{view-transition-name:studio-stage}
::view-transition{pointer-events:none}
/* Only the screen moves: the menu and the bar change at once, and the Studio's own ground shows
   behind the screen while it changes (the browser's white would flash). */
html[data-studio-move]{background:${INK.ground}}
html[data-studio-move]::view-transition-old(root){display:none}
html[data-studio-move]::view-transition-new(root){animation:none}
::view-transition-old(studio-stage){animation:sm-out 90ms ease-in both}
::view-transition-new(studio-stage){animation:sm-in ${MOTION.slide} ${MOTION.ease} both}
::view-transition-group(studio-doc){animation-duration:${MOTION.slide};animation-timing-function:${MOTION.ease}}
::view-transition-old(studio-doc),::view-transition-new(studio-doc){height:100%;width:auto;object-fit:cover;object-position:left center;overflow:clip}
@keyframes sm-out{to{opacity:0}}
@keyframes sm-in{from{opacity:0;transform:translateY(6px)}}
`;

function canMove(): boolean {
  return (
    typeof document !== 'undefined' &&
    typeof document.startViewTransition === 'function' &&
    document.visibilityState === 'visible' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Frames do not run while a transition waits, so this listens for changes, not for frames. */
function waitFor(selector: string, words: string, ms: number): Promise<HTMLElement | null> {
  const find = () =>
    [...document.querySelectorAll<HTMLElement>(selector)].find(
      (el) => el.getClientRects().length && el.textContent?.trim() === words,
    );
  const now = find();
  if (now) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = (el: HTMLElement | null) => {
      seen.disconnect();
      clearTimeout(timer);
      resolve(el);
    };
    const seen = new MutationObserver(() => {
      const el = find();
      if (el) done(el);
    });
    const timer = setTimeout(() => done(null), ms);
    seen.observe(document.body, { childList: true, subtree: true, characterData: true });
  });
}

const name = (el: HTMLElement | null, value: string) => {
  if (el) el.style.viewTransitionName = value;
};

// The name of the document being opened, until it has loaded its own.
let opening: string | null = null;
const openingListeners = new Set<() => void>();
/** Where those words came to rest: the first place reached after the press. */
let openedAt: string | null = null;
function setOpening(next: string | null) {
  if (next === opening) return;
  opening = next;
  openedAt = null;
  openingListeners.forEach((l) => l());
}
/**
 * The words of the link just pressed to open a document, or null. Forgotten once the
 * document's own title has loaded, or on leaving the place it opened at, so the browser's Back
 * button cannot leave an old name in the bar. A list's address can look like a document's
 * ("pages;page"), so this never asks whether a document is open.
 */
export function useOpeningTitle(place: string, loaded: string | null): string | null {
  useEffect(() => {
    if (loaded) setOpening(null);
  }, [loaded]);
  useEffect(() => {
    // "structure/intent" is a doorway: the document's real address follows a moment later.
    if (opening === null || place.includes('/intent')) return;
    if (openedAt === null) openedAt = place;
    else if (openedAt !== place) setOpening(null);
  }, [place]);
  return useSyncExternalStore(
    (l) => {
      openingListeners.add(l);
      return () => openingListeners.delete(l);
    },
    () => opening,
  );
}

/** Change screens with motion. `from` is the element that names the document being opened. */
export function withMotion(go: () => void, from: HTMLElement | null = null): void {
  setOpening(from?.textContent?.trim() || null);
  if (!canMove()) return go();
  const root = document.documentElement;
  const words = from?.textContent?.trim() ?? '';
  root.dataset.studioMove = '';
  name(from, 'studio-doc');
  let to: HTMLElement | null = null;
  let went = false;
  const move = () => {
    if (went) return;
    went = true;
    flushSync(go);
  };
  const vt = document.startViewTransition(async () => {
    name(from, '');
    move();
    if (!from) return;
    to = await waitFor('[data-morph-doc]', words, MORPH_WAIT_MS);
    name(to, 'studio-doc');
  });
  // A skipped transition (a second click, a hidden tab) still has to change the screen.
  vt.ready.catch(() => undefined);
  vt.updateCallbackDone.catch(move);
  vt.finished
    .catch(() => undefined)
    .finally(() => {
      name(from, '');
      name(to, '');
      delete root.dataset.studioMove;
    });
}

type DataAttributes = { [key: `data-${string}`]: string | undefined };

/** The link we are pressing again ourselves: let it through. */
let pressing: HTMLAnchorElement | null = null;

function onLinkClick(e: MouseEvent, basePath: string) {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const target = e.target as HTMLElement;
  const link = target.closest?.<HTMLAnchorElement>('a[href]');
  if (!link || link === pressing || !canMove()) return;
  // A button inside a row's link does its own thing.
  const button = target.closest('button');
  if (button && link.contains(button)) return;
  if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return;
  if (link.isContentEditable) return;
  const path = studioPathOf(link.href, window.location.href);
  if (!path || !toolOfPath(path, basePath)) return;
  if (path === studioPathOf(window.location.href, window.location.href)) return;
  e.preventDefault();
  e.stopPropagation();
  withMotion(() => {
    pressing = link;
    try {
      link.click();
    } finally {
      pressing = null;
    }
  }, link.querySelector<HTMLElement>('[data-morph]'));
}

export function ScreenMotion({
  children,
  ...rest
}: { children: ReactNode } & HTMLAttributes<HTMLDivElement> & DataAttributes) {
  const { basePath } = useWorkspace();
  return (
    <div {...rest} onClickCapture={(e) => onLinkClick(e, basePath)}>
      <style>{SCREEN_MOTION_CSS}</style>
      {children}
    </div>
  );
}

/** The last address in each tool, for this visit. Never stored: a new visit starts fresh. */
export function usePlaces(): Places {
  const { basePath } = useWorkspace();
  const [places, setPlaces] = useState<Places>({});
  const state = useRouterState();
  useEffect(() => {
    const path = studioPathOf(window.location.href, window.location.href);
    if (path) setPlaces((p) => rememberPlace(p, path, basePath));
  }, [state, basePath]);
  return places;
}

/**
 * A tool's menu link that goes back to where you were, or null when there is nowhere to go back
 * to (never opened this visit, or already in it: then the ordinary link opens its front page).
 */
export function useResumeLink(places: Places | undefined) {
  const router = useRouter();
  return (tool: string, currentTool?: string) => {
    const path = places ? resumePath(places, tool, currentTool) : null;
    if (!path) return null;
    const hash = window.location.hash.startsWith('#/');
    return {
      href: hash ? `${window.location.pathname}#${path}` : path,
      onClick: (e: { preventDefault: () => void; metaKey?: boolean; ctrlKey?: boolean }) => {
        if (e.metaKey || e.ctrlKey) return;
        e.preventDefault();
        router.navigateUrl({ path });
      },
    };
  };
}
