// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// One look for the Studio's buttons
// =============================================================================
// Home draws hairline buttons with the site's soft corners; the shared kit (src/sanity/kit,
// not part of the interface) draws dark pills for the same job, so moving from Home to a
// tool changed the buttons under your hand. These rules bring the kit's buttons, Content's
// New buttons and the editor's Publish to Home's: a hairline and the card ground, with the
// accent for the one strong action. The kit's files are shared by every site, so the look is
// laid over them here instead of changed there. Colors, corners and fades are the tokens in
// ui/surface.ts, so light, dark and every menu look read the same way.
// =============================================================================
import { HAIRLINE, INK, MOTION, RADIUS } from '../ui/surface';

const S = '[data-si-shell]';
const ACT = `${S} .ncs-ui .ui-action:not(.ui-action--quiet)`;
const STRONG = `${S} .ncs-ui .ui-action.ui-action--strong`;
const FADE = `${MOTION.fast} ease`;

export const ONE_LOOK_CSS = `
${ACT},${S} .co-new{border-radius:${RADIUS.sm};border:${HAIRLINE};background:${INK.card};color:${INK.ink};font-weight:600;transition:border-color ${FADE},background-color ${FADE},color ${FADE}}
${S} .ncs-ui a.ui-action:not(.ui-action--quiet):not([data-ui]){color:${INK.ink}}
${ACT}:hover,${S} .ncs-ui a.ui-action:not(.ui-action--quiet):not([data-ui]):hover,${S} .co-new:hover{border-color:color-mix(in srgb, ${INK.accent} 55%, ${INK.rule});background:${INK.ground};color:${INK.ink}}
${STRONG},${S} .ncs-ui a.ui-action.ui-action--strong:not([data-ui]){border:1px solid ${INK.accent};background:${INK.accent};color:${INK.onAccent}}
${STRONG}:hover,${S} .ncs-ui a.ui-action.ui-action--strong:not([data-ui]):hover{border-color:${INK.accentDark};background:${INK.accentDark};color:${INK.onAccent};filter:none}
${S} .ncs-ui .ui-action:focus-visible{border-radius:${RADIUS.sm}}
`;
