// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// Small moments for the Studio's own tools
// =============================================================================
// The motion that makes Home, the Inbox, Contacts, the rota and the bell feel
// alive without slowing anyone down. Used ONLY inside the tools we built; never on
// Sanity's own forms, field lists, publish bar or navigation.
//
//   RollingNumber   a count rolls up (or down) to its new number. The old number is
//                   aria-hidden while it leaves, so a screen reader reads one number.
//   SlidingPill     a highlight that slides between the pressed chips of a group
//                   (Inbox views, Contacts stages, rota services). It is drawn over
//                   the chips with pointer-events off, so clicks never wait on it.
//   WordReveal      Home's greeting: each word rises out of its own mask, from the
//                   Details Vault resource text-reveal-01 (SplitText words mode,
//                   yPercent 110, expo out, a short stagger), rebuilt in React and
//                   CSS with no new dependency. Screen readers get the plain words.
//   play()          a one-off Web Animations call (the bell's nudge, a checklist
//                   tick, a rota name settling in).
//   useRise()       true-once when a number goes up after the first real reading.
//
// Every rule: transform and opacity only, 150 to 400ms, and nothing at all under
// prefers-reduced-motion. Colours come from the Studio theme tokens in surface.ts.
// =============================================================================

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react';
import { INK, MOTION, space } from './surface';

/** A strong ease out, close to GSAP's expo.out that text-reveal-01 uses. */
export const EASE_OUT = MOTION.easeOut;

/** MOTION's steps as numbers, for Web Animations and timers. */
export const ms = (v: string) => parseInt(v, 10);

/** True when the person has asked for less motion (checked each time, so a change applies at once). */
export function reducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Runs a short Web Animation on an element, or nothing under reduced motion. Never awaited. */
export function play(
  el: Element | null | undefined,
  frames: Keyframe[],
  ms: number,
  easing: string = EASE_OUT,
): void {
  if (!el || reducedMotion() || typeof (el as HTMLElement).animate !== 'function') return;
  (el as HTMLElement).animate(frames, { duration: Math.min(400, Math.max(150, ms)), easing });
}

/** The shared keyframes, so every tool's flourish is the same flourish. */
export const MOMENTS = {
  /** The bell swings a little, like it was tapped. */
  nudge: [
    { transform: 'rotate(0deg)' },
    { transform: 'rotate(-14deg)', offset: 0.25 },
    { transform: 'rotate(10deg)', offset: 0.5 },
    { transform: 'rotate(-5deg)', offset: 0.75 },
    { transform: 'rotate(0deg)' },
  ],
  /** A badge or box pops: in, a touch past, and back. */
  pop: [
    { transform: 'scale(.7)' },
    { transform: 'scale(1.14)', offset: 0.6 },
    { transform: 'scale(1)' },
  ],
  /** A name settles into its spot. */
  settle: [
    { transform: `translateY(${space(0.75)})`, opacity: 0.35 },
    { transform: 'translateY(0)', opacity: 1 },
  ],
} satisfies Record<string, Keyframe[]>;

// -----------------------------------------------------------------------------
// useRise: did this number just go up?
// -----------------------------------------------------------------------------

/**
 * Returns a number that goes up by one each time `value` rises, but only once `armed`
 * (for the bell: once every source has answered), so the first reading of the day never
 * counts as "new".
 */
export function useRise(value: number, armed: boolean): number {
  const prev = useRef<number | null>(null);
  const [bumps, setBumps] = useState(0);
  useEffect(() => {
    if (!armed) return;
    if (prev.current !== null && value > prev.current) setBumps((b) => b + 1);
    prev.current = value;
  }, [value, armed]);
  return bumps;
}

// -----------------------------------------------------------------------------
// RollingNumber
// -----------------------------------------------------------------------------

interface Roll {
  now: number;
  was: number | null;
  dir: 'up' | 'down';
  id: number;
}

/**
 * A number that rolls to its new value. The first render never moves. The outgoing
 * number is aria-hidden, so the accessible text is always just the current number and
 * nothing is announced on its own (no aria-live).
 */
export function RollingNumber({
  value,
  format = String,
}: {
  value: number;
  format?: (n: number) => string;
}) {
  const [roll, setRoll] = useState<Roll>({ now: value, was: null, dir: 'up', id: 0 });
  // Derived during render (React's "store information from previous renders"), so the
  // new number is in the very first paint after the change.
  if (roll.now !== value) {
    setRoll({ now: value, was: roll.now, dir: value > roll.now ? 'up' : 'down', id: roll.id + 1 });
  }
  useEffect(() => {
    if (roll.was === null) return;
    const id = roll.id;
    const t = window.setTimeout(() => setRoll((r) => (r.id === id ? { ...r, was: null } : r)), 320);
    return () => window.clearTimeout(t);
  }, [roll.id, roll.was]);
  const moving = roll.id > 0 && roll.was !== null && format(roll.was) !== format(roll.now);
  return (
    <span className="adl-roll">
      {moving ? (
        <span key={`o${roll.id}`} className={`adl-roll__out adl-roll--${roll.dir}`} aria-hidden>
          {format(roll.was as number)}
        </span>
      ) : null}
      <span key={`n${roll.id}`} className={moving ? `adl-roll__in adl-roll--${roll.dir}` : ''}>
        {format(roll.now)}
      </span>
    </span>
  );
}

// -----------------------------------------------------------------------------
// SlidingPill
// -----------------------------------------------------------------------------

/**
 * The sliding highlight. Put it inside `host` (which must be position:relative and carry
 * data-pill, so the chips' own pressed background steps aside), and give `group` when the
 * host holds more than one group of chips. It finds the [aria-pressed="true"] chip and
 * slides to it.
 *
 * Built from three pieces (two round caps and a middle that scales), so it moves with
 * transform only and its round ends never stretch.
 */
export function SlidingPill({
  host,
  group,
  watch,
}: {
  host: RefObject<HTMLElement | null>;
  /** A selector for the chip group inside host; leave out when host is the group. */
  group?: string;
  /** Anything that changes when the pressed chip changes (the filter value). */
  watch: unknown;
}) {
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [live, setLive] = useState(false);
  // The pill sits inside its host, so on the first commit this effect runs before React
  // has attached the host's ref. Then it asks for one more pass on the next frame.
  const [retry, setRetry] = useState(0);

  useLayoutEffect(() => {
    const h = host.current;
    if (!h) {
      if (retry > 5) return;
      const id = window.requestAnimationFrame(() => setRetry((n) => n + 1));
      return () => window.cancelAnimationFrame(id);
    }
    const measure = () => {
      const scope = group ? h.querySelector(group) : h;
      const el = scope?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!el || el.offsetParent === null) {
        setBox(null);
        return;
      }
      const a = el.getBoundingClientRect();
      const b = h.getBoundingClientRect();
      setBox({
        x: a.left - b.left + h.scrollLeft - h.clientLeft,
        y: a.top - b.top + h.scrollTop - h.clientTop,
        w: a.width,
        h: a.height,
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(h);
    return () => ro.disconnect();
  }, [host, group, watch, retry]);

  // Transitions switch on after the first placement, so the pill never flies in from 0,0.
  useEffect(() => {
    if (!box || live) return;
    const id = window.requestAnimationFrame(() => setLive(true));
    return () => window.cancelAnimationFrame(id);
  }, [box, live]);

  const r = box ? box.h / 2 : 0;
  const style: CSSProperties = box
    ? { transform: `translate(${box.x}px,${box.y}px)`, height: box.h, opacity: 1 }
    : { opacity: 0 };
  return (
    <span className={live ? 'adl-pill adl-pill--live' : 'adl-pill'} style={style} aria-hidden>
      {box ? (
        <>
          <span
            className="adl-pill__cap adl-pill__cap--l"
            style={{ width: r, borderRadius: `${r}px 0 0 ${r}px` }}
          />
          <span
            className="adl-pill__mid"
            style={{ left: r - 0.5, transform: `scaleX(${Math.max(0, box.w - box.h + 1)})` }}
          />
          <span
            className="adl-pill__cap adl-pill__cap--r"
            style={{
              width: r,
              borderRadius: `0 ${r}px ${r}px 0`,
              transform: `translateX(${box.w - r}px)`,
            }}
          />
        </>
      ) : null}
    </span>
  );
}

// -----------------------------------------------------------------------------
// WordReveal (text-reveal-01, words mode)
// -----------------------------------------------------------------------------

/**
 * Words that rise out of their masks one after another. `play` false renders the plain
 * text (later visits, reduced motion). The words are aria-hidden and the plain text is
 * given once as visually hidden text, so a screen reader reads a normal sentence.
 */
export function WordReveal({
  text,
  play: on,
  delay = 0,
  stagger = 30,
  duration = ms(MOTION.reveal),
}: {
  text: string;
  play: boolean;
  /** Milliseconds before the first word. */
  delay?: number;
  /** Milliseconds between words (text-reveal-01's words mode uses 30). */
  stagger?: number;
  duration?: number;
}) {
  if (!on) return <>{text}</>;
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <>
      <span className="adl-sr">{text}</span>
      <span className="adl-reveal" aria-hidden>
        {words.map((w, i) => (
          <span key={i}>
            <span className="adl-reveal__mask">
              <span
                className="adl-reveal__word"
                style={{
                  animationDelay: `${delay + i * stagger}ms`,
                  animationDuration: `${Math.min(ms(MOTION.reveal), duration)}ms`,
                }}
              >
                {w}
              </span>
            </span>
            {i < words.length - 1 ? ' ' : null}
          </span>
        ))}
      </span>
    </>
  );
}

/**
 * True the first time this is called in a browser tab session for `key`, false after
 * (and always false under reduced motion). Blocked storage plays it once per page load.
 */
export function useOncePerSession(key: string): boolean {
  // Read while rendering, written after (React may run an initializer twice in dev).
  const [first] = useState(() => {
    if (typeof window === 'undefined' || reducedMotion()) return false;
    try {
      return !window.sessionStorage.getItem(key);
    } catch {
      return true; /* storage blocked: play it this once */
    }
  });
  useEffect(() => {
    try {
      window.sessionStorage.setItem(key, '1');
    } catch {
      /* blocked: nothing to remember */
    }
  }, [key]);
  return first;
}

// -----------------------------------------------------------------------------
// The CSS (drawn by each tool next to its own; every class starts .adl-)
// -----------------------------------------------------------------------------

const TINT = `color-mix(in srgb, ${INK.accent} 12%, transparent)`;
const EDGE = `1px solid color-mix(in srgb, ${INK.accent} 50%, transparent)`;

export const DELIGHT_CSS = `
.adl-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}

/* Rolling numbers */
.adl-roll{display:inline-grid;overflow:hidden;vertical-align:bottom;font-variant-numeric:tabular-nums}
.adl-roll>span{grid-area:1/1}
.adl-roll__in.adl-roll--up{animation:adl-in-up ${MOTION.roll} ${EASE_OUT} both}
.adl-roll__in.adl-roll--down{animation:adl-in-down ${MOTION.roll} ${EASE_OUT} both}
.adl-roll__out.adl-roll--up{animation:adl-out-up ${MOTION.roll} ${EASE_OUT} both}
.adl-roll__out.adl-roll--down{animation:adl-out-down ${MOTION.roll} ${EASE_OUT} both}
@keyframes adl-in-up{from{transform:translateY(100%);opacity:0}to{transform:none;opacity:1}}
@keyframes adl-in-down{from{transform:translateY(-100%);opacity:0}to{transform:none;opacity:1}}
@keyframes adl-out-up{from{transform:none;opacity:1}to{transform:translateY(-100%);opacity:0}}
@keyframes adl-out-down{from{transform:none;opacity:1}to{transform:translateY(100%);opacity:0}}

/* The sliding pill: drawn over the chips, never in the way of a click */
.adl-pill{position:absolute;left:0;top:0;width:0;z-index:2;pointer-events:none}
.adl-pill__cap,.adl-pill__mid{position:absolute;top:0;left:0;height:100%;box-sizing:border-box;background:${TINT}}
.adl-pill__cap--l{border:${EDGE};border-right:0}
.adl-pill__cap--r{border:${EDGE};border-left:0}
.adl-pill__mid{width:1px;transform-origin:0 0;border-top:${EDGE};border-bottom:${EDGE}}
.adl-pill--live,.adl-pill--live .adl-pill__cap,.adl-pill--live .adl-pill__mid{transition:transform ${MOTION.glide} ${EASE_OUT}}

/* Word reveal (text-reveal-01): each word rises out of its own mask */
.adl-reveal__mask{display:inline-block;vertical-align:top;overflow:clip;overflow-clip-margin:.06em;margin-bottom:-.18em}
.adl-reveal__word{display:inline-block;padding-bottom:.18em;will-change:transform;animation:adl-rise ${MOTION.reveal} ${EASE_OUT} both}
@keyframes adl-rise{from{transform:translateY(110%)}to{transform:none}}

@media (prefers-reduced-motion:reduce){
  .adl-roll__in,.adl-roll__out,.adl-reveal__word{animation:none!important}
  .adl-roll__out{display:none}
  .adl-pill--live,.adl-pill--live .adl-pill__cap,.adl-pill--live .adl-pill__mid{transition:none}
}
`;
