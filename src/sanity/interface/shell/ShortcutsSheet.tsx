// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// The keyboard shortcuts sheet
// =============================================================================
// Opens on "?" (Shift+/) anywhere in the Studio except while typing in a box, from
// the command palette's "Keyboard shortcuts" row and from the sidebar's foot (those two
// fire SHORTCUTS_OPEN_EVENT). A modal: Esc or the Close button shuts it, Tab stays
// inside it, and focus goes back to where it was. The list and the "?" rule live in
// src/lib/studio-shortcuts.ts (unit tested). It draws into document.body above
// Sanity's layers; on a phone it is one column.
// =============================================================================

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  SHORTCUT_GROUPS,
  isMacPlatform,
  shortcutChips,
  shortcutSpoken,
  shouldOpenOnKey,
} from '../../../lib/studio-shortcuts';

/** Fired by the palette row and the sidebar link to open the sheet. */
export const SHORTCUTS_OPEN_EVENT = 'ncs-studio-shortcuts-open';

export function openShortcuts() {
  window.dispatchEvent(new Event(SHORTCUTS_OPEN_EVENT));
}

export function ShortcutsSheet() {
  const [open, setOpen] = useState(false);
  const returnTo = useRef<HTMLElement | null>(null);

  const show = useCallback(() => {
    returnTo.current = document.activeElement as HTMLElement | null;
    setOpen(true);
  }, []);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (shouldOpenOnKey(e, e.target as HTMLElement | null)) {
        e.preventDefault();
        show();
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener(SHORTCUTS_OPEN_EVENT, show);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(SHORTCUTS_OPEN_EVENT, show);
    };
  }, [show]);

  // Focus goes back to where it was once the sheet has gone.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !open) returnTo.current?.focus?.();
    wasOpen.current = open;
  }, [open]);

  if (!open || typeof document === 'undefined') return null;
  return createPortal(<Sheet onClose={close} />, document.body);
}

function Sheet({ onClose }: { onClose: () => void }) {
  const mac = typeof navigator !== 'undefined' && isMacPlatform(navigator.platform);
  const cardRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    } else if (e.key === 'Tab') {
      // Trap focus: the only controls are the Close buttons, so cycle among them.
      const stops = Array.from(
        cardRef.current?.querySelectorAll<HTMLElement>('button, [href], [tabindex="0"]') ?? [],
      );
      if (stops.length === 0) return;
      const first = stops[0];
      const last = stops[stops.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && at === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && at === last) {
        e.preventDefault();
        first.focus();
      } else if (!cardRef.current?.contains(at)) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  return (
    <div
      className="ashk"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={cardRef}
        className="ashk__card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ashk-title"
        onKeyDown={onKeyDown}
      >
        <div className="ashk__head">
          <h2 id="ashk-title" className="ashk__title">
            Keyboard shortcuts
          </h2>
          <button ref={closeRef} type="button" className="ashk__close" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="ashk__cols">
          {SHORTCUT_GROUPS.map((g) => (
            <section key={g.title} className="ashk__group" aria-label={g.title}>
              <h3 className="ashk__gtitle">{g.title}</h3>
              <ul className="ashk__list">
                {g.items.map((s) => (
                  <li key={s.label} className="ashk__row">
                    <span className="ashk__what">
                      <span className="ashk__label">{s.label}</span>
                      {s.hint ? <span className="ashk__hint">{s.hint}</span> : null}
                    </span>
                    <span
                      className="ashk__keys"
                      role="img"
                      aria-label={shortcutSpoken(s.keys, mac)}
                    >
                      {shortcutChips(s.keys, mac).map((k, i) => (
                        <kbd key={i} aria-hidden>
                          {k}
                        </kbd>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <div className="ashk__foot">
          Press <kbd>Esc</kbd> to close.
        </div>
      </div>
    </div>
  );
}
