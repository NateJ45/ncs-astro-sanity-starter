// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// A glossary word in a guide: a dotted underline that opens a small card (card 243)
// =============================================================================
// The word is a real button and the card a native popover, so it sits above everything, a
// tap, Enter or Space opens it, and Escape or a press anywhere else closes it. Resting the
// mouse on the word, or reaching it with Tab, opens it too; a press then keeps it open
// instead of shutting it. The mouse can move onto the card, and Tab goes on into its links.
// Screen readers hear the meaning with the word (aria-describedby), open or not.
// =============================================================================

import { createContext, useContext, useEffect, useId, useRef, type PointerEvent } from 'react';
import { GLOSSARY_SLUG, type GlossaryTerm } from '../../../lib/guide-glossary';
import { GuideAnchor } from './links';

/** The glossary, and the guide being read (its words do not link to itself). */
export const GuideWords = createContext<{ slug?: string; byId: Map<string, GlossaryTerm> }>({
  byId: new Map(),
});

const EDGE = 8;

export function GuideTerm({ id, text }: { id: string; text: string }) {
  const { slug, byId } = useContext(GuideWords);
  const term = byId.get(id);
  const uid = useId();
  const word = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLSpanElement>(null);
  /** Opened by resting or by Tab, not by a press. */
  const soft = useRef(false);
  /** Closing gives focus back to the word, which must not open it again. */
  const closing = useRef(false);
  const timer = useRef<number>(undefined);

  const isOpen = () => Boolean(card.current?.matches(':popover-open'));
  const hide = () => isOpen() && card.current?.hidePopover();

  /** Under the word, or over it where there is no room. Never past an edge of the screen. */
  const place = useRef(() => {
    const w = word.current;
    const c = card.current;
    if (!w || !c?.matches(':popover-open')) return;
    const at = w.getClientRects()[0] ?? w.getBoundingClientRect();
    const high = window.innerHeight;
    if (at.bottom < 0 || at.top > high) return c.hidePopover(); // scrolled away
    const right = document.documentElement.clientWidth - c.offsetWidth - EDGE;
    const under = at.bottom + EDGE;
    const over = at.top - EDGE - c.offsetHeight;
    const fits = under + c.offsetHeight <= high - EDGE;
    const top = fits ? under : over >= EDGE ? over : high - EDGE - c.offsetHeight;
    c.style.left = `${Math.max(EDGE, Math.min(at.left, right))}px`;
    c.style.top = `${Math.max(EDGE, top)}px`;
  }).current;
  const stop = () => {
    window.removeEventListener('scroll', place, { capture: true });
    window.removeEventListener('resize', place);
  };
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      stop();
    },
    [],
  );

  if (!term) return text;

  const openSoftly = () => {
    if (isOpen() || !card.current) return;
    soft.current = true;
    card.current.showPopover();
  };
  const enter = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    window.clearTimeout(timer.current);
    if (!isOpen()) timer.current = window.setTimeout(openSoftly, 300);
  };
  const leave = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const held = card.current?.contains(document.activeElement);
      const onWord = word.current?.matches(':focus-visible');
      if (soft.current && !held && !onWord) hide();
    }, 250);
  };
  const about = term.guide && term.guide.slug !== slug ? term.guide : undefined;

  return (
    <span
      onPointerEnter={enter}
      onPointerLeave={leave}
      onBlur={(e) => {
        // Tab has moved on. A press elsewhere is the browser's own to close.
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) hide();
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !isOpen()) return;
        e.preventDefault();
        e.stopPropagation(); // the panel or dialog round the guide stays open
        hide();
      }}
    >
      <button
        ref={word}
        type="button"
        className="wk-term"
        popoverTarget={`${uid}card`}
        aria-haspopup="dialog"
        aria-describedby={`${uid}means`}
        onFocus={(e) => {
          if (!closing.current && e.currentTarget.matches(':focus-visible')) openSoftly();
        }}
        onClick={(e) => {
          window.clearTimeout(timer.current);
          if (soft.current && isOpen()) e.preventDefault(); // it is open already: keep it
          soft.current = false;
        }}
      >
        {text}
      </button>
      <span
        ref={card}
        id={`${uid}card`}
        className="wk-card"
        popover="auto"
        role="dialog"
        aria-labelledby={`${uid}word`}
        onBeforeToggle={(e) => {
          closing.current = e.newState === 'closed';
        }}
        onToggle={(e) => {
          const open = e.newState === 'open';
          closing.current = false;
          word.current?.toggleAttribute('data-open', open);
          stop();
          if (!open) {
            soft.current = false;
            return;
          }
          place();
          window.addEventListener('scroll', place, { capture: true, passive: true });
          window.addEventListener('resize', place);
        }}
      >
        <span className="wk-card__word" id={`${uid}word`}>
          {term.word}
        </span>
        <span id={`${uid}means`}>{term.means}</span>
        <span className="wk-card__foot">
          {about && (
            <GuideAnchor slug={about.slug} section={about.section}>
              More<span className="ui-sr">{`: ${about.title}`}</span>
            </GuideAnchor>
          )}
          <GuideAnchor slug={GLOSSARY_SLUG} section={term.id}>
            {about ? 'Glossary' : 'More'}
            <span className="ui-sr">{about ? `: ${term.word}` : ` about ${term.word}`}</span>
          </GuideAnchor>
        </span>
      </span>
    </span>
  );
}
