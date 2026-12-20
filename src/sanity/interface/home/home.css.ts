// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Studio Home's CSS (Home.tsx), drawn once in a <style> tag
// =============================================================================
// Every class starts .ahm so nothing leaks. The shared surface system (cards, skeletons,
// empty states, fades, the 8px scale and the palette) lives in ../ui/surface.ts and is
// drawn first; this file only lays Home out. Quiet on purpose: hairline cards, no stacked
// shadows, one solid button per area, and a card earns color only when it needs attention.
//
// Layout follows the pane, not the window (container queries on .ahm). Under 760px every
// arrangement is one column, what needs you first. From 760px:
//   columns   two columns, three from 1440px when the site lists three
//   split     a wide main column and a slim side one
//   board     the hello beside the actions, then an even grid of cards
//   focus     one narrow, centered column
// =============================================================================

import { HAIRLINE, INK, MOTION, RADIUS, SURFACE_CSS, space } from '../ui/surface';

const { ink: INKC, muted: MUTED, rule: RULE, soft: SOFT, accent: ACCENT, ground: GROUND } = INK;
const ACCENT_DARK = INK.accentDark;
const FADE = `${MOTION.fast} ${MOTION.ease}`;

export const HOME_CSS = `${SURFACE_CSS}
.ahm-scroll{height:100%;overflow-y:auto;background:${GROUND}}
.ahm{container-type:inline-size;font-family:var(--si-body);color:${INKC}}
.ahm__in{max-width:1680px;margin:0 auto;padding:${space(4)} ${space(4)} ${space(5)};display:grid;gap:${space(3)}}
.ahm *{box-sizing:border-box}

/* ---------- Greeting band: hello, the date, then the quick actions in one row ---------- */
.ahm-band{position:relative;overflow:hidden;display:grid;gap:${space(2.5)};padding:${space(3)} ${space(3)} ${space(3)};border-radius:${RADIUS.md};background:var(--si-card);border:${HAIRLINE}}
.ahm-band__art{position:absolute;right:${space(3)};top:${space(3)};max-height:calc(100% - ${space(6)});width:auto;pointer-events:none}
.ahm-band[data-greeting="plain"]{background:transparent;border-color:transparent;padding:${space(1)} 0 0}
.ahm-band[data-greeting="filled"]{background:var(--si-rail);border-color:var(--si-rail);color:var(--si-rail-ink)}
.ahm-band[data-greeting="filled"] :is(.ahm-greet__hello,.ahm-greet__date,.ahm-greet__line,.ahm-greet__sep){color:var(--si-rail-ink)}
/* The site's large drawing (card 249): its large cut beside the hello, its 48px cut on a narrow pane. */
.ahm-band--drawn{grid-template-columns:auto minmax(0,1fr);column-gap:${space(3)};align-items:center}
.ahm-band--drawn .ahm-band__large{grid-row:1 / span 2}
.ahm-band--drawn .ahm-band__small{display:none}
.ahm-first{display:flex;align-items:center;gap:${space(1.5)}}
.ahm-greet{position:relative;display:grid;gap:${space(0.5)}}
.ahm-greet__hello{margin:0;font-family:var(--si-display);font-weight:var(--si-heading-weight);font-size:clamp(24px,1vw + 16px,30px);line-height:1.15;color:${INKC}}
.ahm-greet__date{margin:0;font-size:14px;color:${MUTED};display:flex;flex-wrap:wrap;gap:${space(0.5)} ${space(1)}}
.ahm-greet__sep{color:${RULE}}
.ahm-greet__line{margin:${space(0.5)} 0 0;max-width:62ch;font-size:14px;line-height:1.5}

.ahm-actions{position:relative;display:flex;flex-wrap:wrap;gap:${space(1)}}
.ahm-act{display:inline-flex;align-items:center;gap:${space(1)};min-height:36px;padding:0 ${space(1.5)} 0 ${space(1.25)};border-radius:${RADIUS.sm};border:${HAIRLINE};background:var(--si-card);color:${INKC};font:inherit;font-size:14px;font-weight:600;text-decoration:none;white-space:nowrap;transition:border-color ${FADE},background-color ${FADE},color ${FADE}}
.ahm-act svg{width:18px;height:18px;color:${ACCENT};flex:none}
.ahm-act:hover{border-color:color-mix(in srgb, ${ACCENT} 55%, ${RULE});background:${GROUND}}
[data-si-shell] .ahm a:focus-visible{outline:2px solid ${ACCENT};outline-offset:2px}
.ahm-act:focus-visible{outline:2px solid ${ACCENT};outline-offset:2px}
.ahm-act--main{background:${ACCENT};border-color:${ACCENT};color:var(--si-on-accent)}
.ahm-act--main svg{color:var(--si-on-accent)}
.ahm-act--main:hover{background:${ACCENT_DARK};border-color:${ACCENT_DARK};color:var(--si-on-accent)}

/* ---------- Columns ---------- */
.ahm-cols{display:grid;grid-template-columns:minmax(0,1fr);gap:${space(2)};align-items:start}
.ahm-col{display:contents}
.ahm-needs{order:1}.ahm-site{order:2}.ahm-coming{order:3}.ahm-recent{order:4}.ahm-stats{order:5}.ahm-cols .ahm-col > :where(:not(.asu-card):not(.ahm-col)){order:6}.ahm-extra{order:2}

/* ---------- Card heads (the frame itself is .asu-card) ---------- */
.ahm-card__head{display:flex;align-items:center;flex-wrap:wrap;gap:${space(0.75)} ${space(1.5)};min-width:0}
.ahm-card__title{margin:0;flex:1 1 auto;display:flex;align-items:center;gap:${space(1)};font-family:var(--si-display);font-weight:var(--si-heading-weight);font-size:18px;line-height:1.2;color:${INKC}}
.ahm-card__count{display:inline-grid;place-items:center;min-width:22px;height:22px;padding:0 7px;border-radius:${RADIUS.pill};background:${SOFT};font-family:var(--si-body);font-size:12.5px;font-weight:700;color:${INKC}}
.asu-card--alert .ahm-card__count{background:${ACCENT};color:var(--si-on-accent)}
.ahm-card__note{font-size:13.5px;color:${MUTED}}
.asu-card--alert .ahm-card__note{color:${ACCENT_DARK};font-weight:600}
.ahm-card__link{font-size:14px}
.ahm-link{background:none;border:0;padding:0;font:inherit;color:${ACCENT};text-decoration:underline;text-decoration-color:color-mix(in srgb, ${ACCENT} 35%, transparent);text-underline-offset:3px;cursor:pointer;transition:text-decoration-color ${FADE}}
.ahm-link:hover{text-decoration-color:${ACCENT}}
.ahm-link:focus-visible{outline:2px solid ${ACCENT};outline-offset:2px;border-radius:3px}
.ahm-calm{margin:0;font-size:14px;line-height:1.55;color:${MUTED}}
.ahm-calm--small{font-size:13px}

/* Buttons */
.ahm-btn{display:inline-flex;align-items:center;justify-content:center;gap:${space(1)};min-height:36px;padding:0 ${space(2)};border-radius:${RADIUS.sm};border:${HAIRLINE};background:var(--si-card);color:${INKC};font:inherit;font-size:14px;font-weight:600;text-decoration:none;white-space:nowrap;cursor:pointer;transition:border-color ${FADE},background-color ${FADE},color ${FADE}}
.ahm-btn:hover{border-color:color-mix(in srgb, ${ACCENT} 55%, ${RULE});background:${GROUND}}
.ahm-btn:focus-visible{outline:2px solid ${ACCENT};outline-offset:2px}
.ahm-btn:disabled{opacity:.6;cursor:default}
.ahm-btn svg{width:16px;height:16px}
.ahm-btn--solid{background:${ACCENT};border-color:${ACCENT};color:var(--si-on-accent)}
.ahm-btn--solid:hover{background:${ACCENT_DARK};border-color:${ACCENT_DARK};color:var(--si-on-accent)}
.ahm-btn--small{min-height:32px;padding:0 ${space(1.5)};font-size:13.5px;flex:none}
.ahm-skel-inline{display:inline-block;width:150px;height:12px;border-radius:6px;vertical-align:middle;background:${SOFT}}

/* ---------- Rows (Needs you, launch list, Recent edits) ---------- */
.ahm-list{list-style:none;margin:0;padding:0;display:grid}
.ahm-row{display:flex;align-items:center;gap:${space(1.5)};min-height:52px;padding:${space(1)} 0;border-top:${HAIRLINE};min-width:0}
.ahm-row:first-child{border-top:0;padding-top:0}
.ahm-list--tight .ahm-row{min-height:44px}
.ahm-row__words{flex:1 1 auto;display:grid;gap:2px;min-width:0}
.ahm-row__title{font-size:14.5px;font-weight:600;color:${INKC};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-decoration:none}
a.ahm-row__hit{transition:color ${FADE}}
a.ahm-row__hit:hover{color:${ACCENT};text-decoration:underline;text-underline-offset:3px}
a.ahm-row__hit:focus-visible{outline:2px solid ${ACCENT};outline-offset:2px;border-radius:3px}
.ahm-row__meta{font-size:13px;line-height:1.4;color:${MUTED};display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ahm-row__icon{flex:none;width:32px;height:32px;border-radius:${RADIUS.sm};display:grid;place-items:center;background:${SOFT};color:${MUTED};font-size:18px}
.ahm-row__icon svg{width:18px;height:18px}
.ahm-showall{justify-self:start;background:none;border:0;padding:${space(0.5)} 0;font:inherit;font-size:14px;font-weight:600;color:${ACCENT};cursor:pointer}
.ahm-showall:hover{text-decoration:underline;text-underline-offset:3px}
.ahm-showall:focus-visible{outline:2px solid ${ACCENT};outline-offset:2px;border-radius:3px}
.ahm-date{flex:none;width:40px;height:42px;border-radius:${RADIUS.sm};border:${HAIRLINE};display:grid;place-items:center;align-content:center;line-height:1;background:${GROUND}}
.ahm-date__mon{font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${ACCENT}}
.ahm-date__day{font-family:var(--si-display);font-size:17px;color:${INKC};margin-top:2px}

/* ---------- Your website ---------- */
.ahm-pill-wait{display:inline-block;width:64px;height:22px;border-radius:${RADIUS.pill};background:${SOFT}}
/* The thumbnail: a slim address bar, then the live page scaled to fit. Shown only once the
   page has painted something; until then a skeleton, and if it never does, no frame at all. */
.ahm-shot{position:relative;display:block;border-radius:${RADIUS.pic};overflow:hidden;border:${HAIRLINE};background:var(--si-card);text-decoration:none;color:inherit;transition:border-color ${FADE}}
.ahm-shot:hover{border-color:color-mix(in srgb, ${ACCENT} 55%, ${RULE})}
.ahm-shot:focus-visible{outline:2px solid ${ACCENT};outline-offset:2px}
.ahm-shot__bar{display:flex;align-items:center;gap:${space(1)};height:28px;padding:0 ${space(1.5)};border-bottom:${HAIRLINE};background:${GROUND};font-size:12px;color:${MUTED};white-space:nowrap;overflow:hidden}
.ahm-shot__bar svg{width:14px;height:14px;flex:none}
.ahm-shot__view{position:relative;display:block;aspect-ratio:16 / 9;overflow:hidden;background:var(--si-card)}
.ahm-shot__frame{position:absolute;top:0;left:0;max-width:none;max-height:none;border:0;transform-origin:0 0;pointer-events:none;background:var(--si-card);transition:opacity ${MOTION.base} ${MOTION.ease}}
.ahm-shot__skel{position:absolute;inset:0;display:grid;align-content:start;gap:${space(1.5)};padding:${space(2)}}
.ahm-shot__skel .asu-skel__line{height:10px}
.ahm-shot__skel .asu-skel__line:first-child{height:44px;border-radius:6px;width:100%}
.ahm-site__row{display:flex;align-items:center;justify-content:space-between;gap:${space(1)} ${space(2)};flex-wrap:wrap}
.ahm-site__when{margin:0;font-size:14px;color:${MUTED}}
.ahm-site__problem{display:grid;gap:${space(1)};justify-items:start;padding:${space(1.5)} ${space(2)};border-radius:${RADIUS.sm};background:color-mix(in srgb, ${ACCENT} 6%, var(--si-card));border:1px solid color-mix(in srgb, ${ACCENT} 25%, ${RULE})}
.ahm-site__problem p{margin:0;font-size:14px;line-height:1.5}
.ahm-bar{height:6px;border-radius:3px;background:${SOFT};overflow:hidden}
.ahm-bar__fill{display:block;height:100%;border-radius:3px;background:${ACCENT};transition:width .4s ${MOTION.ease}}
/* The setup checklist: a box, the job and why, one line of where it stands, then Do it. */
.ahm-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.ahm-list--check{gap:0}
.ahm-check{border-top:${HAIRLINE};min-width:0}
.ahm-check:first-child{border-top:0}
.ahm-check__head{display:flex;align-items:center;gap:${space(1.5)};width:100%;min-height:44px;padding:${space(0.75)} 0;border:0;background:transparent;font:inherit;color:${INKC};text-align:left;cursor:pointer}
.ahm-check__head:focus-visible{outline:2px solid ${ACCENT};outline-offset:2px;border-radius:${RADIUS.sm}}
.ahm-check__head:hover .ahm-check__title{text-decoration:underline;text-decoration-color:color-mix(in srgb, ${INKC} 30%, transparent);text-underline-offset:3px}
.ahm-check__box{flex:none;display:grid;place-items:center;width:22px;height:22px;border-radius:6px;border:1.5px solid ${RULE};background:var(--si-card);color:var(--si-card)}
.ahm-check__box svg{width:18px;height:18px}
.ahm-check--done .ahm-check__box{background:var(--si-ok-fg);border-color:var(--si-ok-fg)}
.ahm-check__title{flex:1 1 auto;min-width:0;font-size:14.5px;font-weight:650;color:${INKC}}
.ahm-check--done .ahm-check__title{font-weight:600;color:${MUTED}}
.ahm-check__chev{flex:none;width:20px;height:20px;color:${MUTED};transition:transform ${MOTION.base} ${MOTION.ease}}
.ahm-check__head[aria-expanded="true"] .ahm-check__chev{transform:rotate(180deg)}
.ahm-check__panel{display:grid;gap:${space(0.75)};padding:0 0 ${space(1.5)} calc(22px + ${space(1.5)})}
.ahm-check__panel[hidden]{display:none}
.ahm-check__panel:not([hidden]){animation:asu-fade ${MOTION.base} ${MOTION.ease} both}
.ahm-check__why{font-size:13.5px;line-height:1.45;color:${INKC}}
.ahm-check .ahm-row__meta{display:block;-webkit-line-clamp:unset}
.ahm-check__acts{display:flex;flex-wrap:wrap;align-items:center;gap:${space(1)} ${space(2)};margin-top:${space(0.5)};font-size:13.5px}
.ahm-check__acts .ahm-link{min-height:44px}
.asu-card.ahm-launch--folded{display:flex;flex-wrap:wrap;align-items:center;gap:${space(1)} ${space(1.5)}}
.ahm-launch--folded .ahm-link{min-height:44px}

/* ---------- Stats strip ---------- */
.ahm-stats{padding:${space(2)} ${space(3)}}
.ahm-stats__row{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:${space(1.5)} ${space(2.5)};align-items:end}
.ahm-stat{display:grid;gap:2px;min-width:0}
.ahm-stat__value{font-family:var(--si-display);font-size:24px;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ahm-stat__sub{display:flex;flex-wrap:wrap;gap:0 6px;font-size:12.5px;color:${MUTED}}
.ahm-delta{font-weight:700}
.ahm-delta--up{color:var(--si-ok-fg)}
.ahm-delta--down{color:${ACCENT}}
.ahm-stats__more{font-size:14px;justify-self:start;align-self:center}

/* ---------- Foot ---------- */
.ahm-foot{display:flex;flex-wrap:wrap;align-items:center;gap:${space(1)} ${space(2)};padding-top:${space(0.5)};font-size:13.5px;color:${MUTED}}

/* ---------- Layouts ---------- */
@container (max-width:759px){
  .ahm__in{padding:${space(2)} ${space(2)} ${space(3)};gap:${space(2)}}
  .ahm-band{padding:${space(2)} ${space(2)} ${space(2.5)};gap:${space(2)}}
  .ahm-band__art{display:none}
  .ahm-band--drawn{column-gap:${space(1.5)}}
  .ahm-band--drawn .ahm-band__large{display:none}
  .ahm-band--drawn .ahm-band__small{display:block}
  .ahm-band--drawn .ahm-actions{grid-column:1 / -1}
  /* Phone: the quick actions as a two-up grid of thumb-sized buttons. */
  .ahm-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));max-width:none}
  .ahm-act{min-height:44px;white-space:normal;line-height:1.2;padding:${space(0.75)} ${space(1.25)}}
  /* An odd last button (five actions make three rows of two) spans the row instead of sitting alone. */
  .ahm-act:last-child:nth-child(odd){grid-column:1 / -1}
  .ahm-btn--small{min-height:40px}
  .asu-card{padding:${space(2)}}
  .ahm-stats{padding:${space(2)}}
  /* A need: the pill and its button on one line, the words full width under them. */
  .ahm-row--need{display:grid;grid-template-columns:auto 1fr auto;grid-template-areas:"pill . btn" "words words words";gap:6px 10px;align-items:center}
  .ahm-row--need > :first-child{grid-area:pill}
  .ahm-row--need .ahm-row__words{grid-area:words}
  .ahm-row--need .ahm-btn{grid-area:btn}
  .ahm-row__title{white-space:normal}
  .ahm-site__row .ahm-btn--solid{width:100%}
}
@container (max-width:359px){
  .ahm-actions{grid-template-columns:minmax(0,1fr)}
}
@container (min-width:760px){
  .ahm-cols{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
  .ahm-cols[data-columns="1"]{grid-template-columns:minmax(0,1fr)}
  .ahm-col{display:grid;gap:${space(2)};align-content:start;min-width:0}
  .ahm-cols .ahm-col > *{order:0}
  .ahm-cols[data-arrangement="split"]{grid-template-columns:minmax(0,1.7fr) minmax(0,1fr)}
  .ahm__in[data-arrangement="focus"]{max-width:820px;padding-top:${space(6)}}
  .ahm__in[data-arrangement="split"]{max-width:1320px}
  .ahm-cols[data-arrangement="board"] .ahm-col{grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));align-items:stretch}
  .ahm-cols[data-arrangement="board"] .ahm-stats{grid-column:1 / -1}
  .ahm__in[data-arrangement="board"] .ahm-band{grid-template-columns:minmax(0,1fr) auto;align-items:center}
  .ahm__in[data-arrangement="board"] .ahm-band--drawn{grid-template-columns:auto minmax(0,1fr) auto}
  .ahm__in[data-arrangement="board"] .ahm-band--drawn .ahm-band__large{grid-row:auto}
  .ahm__in[data-arrangement="board"] .ahm-band--drawn .ahm-actions{max-width:430px}
  .ahm__in[data-arrangement="board"] .ahm-actions{justify-content:flex-end;max-width:520px}
}
/* A medium pane leaves the picture too little room beside the hello. */
@container (max-width:1099px){
  .ahm-band__art{display:none}
}
@container (min-width:1440px){
  .ahm-cols[data-arrangement="columns"][data-columns="3"]{grid-template-columns:minmax(0,1.05fr) minmax(0,1fr) minmax(0,.9fr)}
  .ahm-cols[data-arrangement="columns"][data-columns="3"] .ahm-col--rest{display:contents}
}
@media (prefers-reduced-motion:reduce){
  .ahm-check__panel:not([hidden]){animation:none}
  .ahm-act,.ahm-btn,.ahm-link,.ahm-shot,.ahm-shot__frame,.ahm-bar__fill,.ahm-check__chev,.ahm-more summary svg,a.ahm-row__hit{transition:none}
}
`;
