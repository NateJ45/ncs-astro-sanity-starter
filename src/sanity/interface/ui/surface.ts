// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand (the values, not the class names other files use)
// =============================================================================
// What every Studio interface surface shares: colors, type, space, corners, motion
// =============================================================================
// The colors are CSS variables (--si-*) written once by the shell from the brand
// (ui/vars.ts, src/lib/studio-interface-palette.ts), so a site changes them in its
// config and light and dark are the same stylesheet. Never type a color in a
// component: use INK here, or a tone from ui/status.tsx.
//
// The shared classes (.asu-*) are cards, skeletons, empty states and the fade.
// =============================================================================

/** The palette every interface surface draws with, as CSS variables. */
export const INK = {
  ground: 'var(--si-ground)',
  card: 'var(--si-card)',
  ink: 'var(--si-ink)',
  muted: 'var(--si-muted)',
  rule: 'var(--si-rule)',
  soft: 'var(--si-soft)',
  tint: 'var(--si-tint)',
  accent: 'var(--si-accent)',
  accentDark: 'var(--si-accent-dark)',
  onAccent: 'var(--si-on-accent)',
  link: 'var(--si-link)',
  ring: 'var(--si-ring)',
  rail: 'var(--si-rail)',
} as const;

export const FONT = {
  body: 'var(--si-body)',
  display: 'var(--si-display)',
} as const;

/** The 8px spacing scale: space(1) is 8px, space(0.5) is 4px. */
export const space = (n: number) => `${n * 8}px`;

export const RADIUS = {
  sm: 'var(--si-r-sm)',
  md: 'var(--si-r-md)',
  pic: 'var(--si-r-pic)',
  pill: '999px',
} as const;

/**
 * Fades are 150 to 200ms; anything longer reads as slow in a tool. The small moments in
 * ui/delight.tsx (a count rolling, the sliding pill, Home's greeting) use the longer
 * steps, never past 400ms, and never block a click.
 */
export const MOTION = {
  fast: '150ms',
  base: '180ms',
  /** A panel or card sliding in beside the list. */
  slide: '220ms',
  /** A count rolling to its new number. */
  roll: '260ms',
  /** The sliding pill moving between chips; a name settling in. */
  glide: '300ms',
  /** One word of Home's greeting rising (the most any moment takes). */
  reveal: '400ms',
  ease: 'cubic-bezier(.2,.7,.2,1)',
  /** A strong ease out, close to GSAP's expo.out (text-reveal-01). */
  easeOut: 'cubic-bezier(.16,1,.3,1)',
} as const;

/** The one hairline every card, row and bar uses. */
export const HAIRLINE = `1px solid ${INK.rule}`;

/**
 * The shared classes, drawn once per screen that uses them (Home puts this in its <style>).
 * Every class starts .asu- so nothing collides with Sanity's own.
 */
export const SURFACE_CSS = `
.asu-card{position:relative;display:grid;gap:${space(2)};align-content:start;min-width:0;padding:${space(2.5)} ${space(3)} ${space(3)};border-radius:${RADIUS.md};background:${INK.card};border:${HAIRLINE};box-sizing:border-box}
.asu-card--alert{border-color:color-mix(in srgb, ${INK.accent} 40%, ${INK.rule})}
.asu-card--alert::before{content:"";position:absolute;left:-1px;right:-1px;top:-1px;height:3px;border-radius:${RADIUS.md} ${RADIUS.md} 0 0;background:${INK.accent}}
.asu-eyebrow{font-size:12px;font-weight:650;letter-spacing:.06em;text-transform:uppercase;color:${INK.muted}}
.asu-num{font-variant-numeric:tabular-nums;font-feature-settings:"tnum" 1}

/* Skeletons: bars at the size the content will take, a slow, quiet pulse. */
.asu-skel{display:grid;gap:${space(1.5)};padding:${space(0.5)} 0}
.asu-skel__line{display:block;height:12px;border-radius:6px;background:${INK.soft};animation:asu-pulse 1.4s ease-in-out infinite}
.asu-skel__line:nth-child(2n){width:82%}
.asu-skel__line:nth-child(3n){width:64%}
.asu-skel__row{display:flex;align-items:center;gap:${space(1.5)}}
.asu-skel__dot{flex:none;width:56px;height:20px;border-radius:${RADIUS.pill};background:${INK.soft};animation:asu-pulse 1.4s ease-in-out infinite}
.asu-skel__row .asu-skel__line{flex:1 1 auto}
@keyframes asu-pulse{0%,100%{opacity:1}50%{opacity:.55}}

/* Empty state: an icon, one line, one action. */
.asu-empty{display:grid;justify-items:center;text-align:center;gap:${space(1)};padding:${space(2)} ${space(2)} ${space(1)}}
.asu-empty__art{width:56px;height:56px;display:grid;place-items:center;font-size:48px;line-height:1}
.asu-empty__art svg,.asu-empty__art img{width:48px;height:48px}
.asu-empty__title{margin:${space(0.5)} 0 0;font-size:15px;font-weight:650;color:${INK.ink}}
.asu-empty__text{margin:0;max-width:34ch;font-size:14px;line-height:1.5;color:${INK.muted}}
.asu-empty__action{margin-top:${space(0.5)}}

/* Fade in: content arriving in place of its skeleton. */
.asu-fade{animation:asu-fade ${MOTION.base} ${MOTION.ease} both}
@keyframes asu-fade{from{opacity:0}to{opacity:1}}

@media (prefers-reduced-motion:reduce){
  .asu-skel__line,.asu-skel__dot,.asu-fade{animation:none}
}
`;
