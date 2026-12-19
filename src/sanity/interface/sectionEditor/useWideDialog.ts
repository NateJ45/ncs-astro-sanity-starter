// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// useWideDialog - lifts a Studio dialog out of its pane to cover the editing area
// =============================================================================
// Used by the section editor (SectionHeader) and the Add a section dialog
// (AddSectionDialog). The stylesheets size the dialog themselves (the layer
// covers the window until it is measured); this only hands them the box of the
// editing area, so the dimmed layer starts under the Studio's top bar and beside
// its sidebar instead of over them.
// =============================================================================

import { useLayoutEffect } from 'react';

/**
 * Sanity draws a dialog inside the document pane, so with the page list
 * open beside it the dialog can be no wider than that pane (about 620px at 1280).
 * The stylesheet lifts it out to cover the editing area (every pane, below the top
 * bar) and sizes the card itself (sectionEditor.css.ts, part 4), and does that with
 * no help from this code, so the editor is the right size even if this never runs.
 * This only measures the editing area and hands the box to the stylesheet as custom
 * properties on the dialog, so the page behind is dimmed from just under the top
 * bar. The dialog is portaled in a moment after the header mounts, so it looks again
 * on the next frames until it finds it. Without a pane layout around it (the
 * Presentation tool's panel) the dialog simply covers the window.
 */
export function useWideDialog(ref: React.RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    let dialog: HTMLElement | null | undefined;
    let area: HTMLElement | null | undefined;
    let ro: ResizeObserver | null = null;
    let frame = 0;
    const place = () => {
      if (!dialog || !area) return;
      const r = area.getBoundingClientRect();
      dialog.style.setProperty('--ase-top', `${Math.round(r.top)}px`);
      dialog.style.setProperty('--ase-left', `${Math.round(r.left)}px`);
      dialog.style.setProperty('--ase-width', `${Math.round(r.width)}px`);
      dialog.style.setProperty('--ase-height', `${Math.round(r.height)}px`);
      dialog.setAttribute('data-ase-wide', '');
    };
    const find = (triesLeft: number) => {
      dialog = ref.current?.closest<HTMLElement>('[data-ui="Dialog"]');
      area = dialog?.closest<HTMLElement>('[data-ui="PaneLayout"]');
      if (dialog && area) {
        place();
        ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
        ro?.observe(area);
        return;
      }
      if (triesLeft > 0) frame = requestAnimationFrame(() => find(triesLeft - 1));
    };
    find(30);
    window.addEventListener('resize', place);
    return () => {
      cancelAnimationFrame(frame);
      ro?.disconnect();
      window.removeEventListener('resize', place);
      dialog?.removeAttribute('data-ase-wide');
    };
  }, [ref]);
}
