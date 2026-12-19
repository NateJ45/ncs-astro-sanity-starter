// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// The live preview's CSS, put into <head> once
// =============================================================================
// usePreviewStyles() is called by the page list beside the preview and by the
// toolbar above it, so the sheet is there whenever the Presentation tool is.
// Colors and fonts are the --si-* variables (ui/vars.ts), so both color schemes
// follow the brand.
//
//   1. The "This page / All pages" switch at the top of the left panel.
//   2. The page outline (.apo-): card rows, the "+" gaps, the drop line.
//   3. The toolbar (.apt-): page switcher, Desktop / Phone, Edit mode, Open.
//   4. The phone view: a real 390px phone in a simple frame, centred.
//   5. The section editor opens wide: the right panel widens while a section is
//      open (and the left panel folds away), so the preview stays in view.
//
// 4 and 5 restyle Sanity's own Presentation panels, found by the ids Sanity gives
// them (presentation-narrow-panel-preview / -content / -navigator). If a Sanity
// release renames them, these rules simply stop matching and the tool looks the
// way Sanity draws it: nothing breaks.
// =============================================================================

import { atScale } from '../ui/vars';
import { useInsertionEffect } from 'react';

const ACCENT = 'var(--si-accent)';
const INK = 'var(--si-ink)';
const MUTED = 'var(--si-muted)';
const PAPER = 'var(--si-ground)';
const CARD = 'var(--si-card)';
const TINT = 'var(--si-tint)';
const RULE = 'var(--si-rule)';
const WASH = 'var(--si-soft)';

const PREVIEW = '#presentation-narrow-panel-preview';
const CONTENT = '#presentation-narrow-panel-content';
const NAVIGATOR = '#presentation-narrow-panel-navigator';

/** The real phone the Phone view draws: an iPhone 14/15 viewport. */
export const PHONE_WIDTH = 390;
export const PHONE_HEIGHT = 844;
const BEZEL = 10;

const CSS = `
/* ---------- 1. The panel switch ---------- */
.apn-tabs{display:grid;grid-template-columns:1fr 1fr;gap:2px;padding:3px;margin:0 0 4px;border:1px solid ${RULE};border-radius:999px;background:${WASH};font-family:var(--si-body)}
.apn-tab{min-height:34px;padding:0 10px;border:0;border-radius:999px;background:transparent;color:${MUTED};font:600 13px/1 var(--si-body);cursor:pointer;white-space:nowrap}
.apn-tab:hover{color:${INK}}
.apn-tab[aria-selected=true]{background:${CARD};color:${INK};box-shadow:0 1px 2px color-mix(in srgb,var(--si-ink) 18%,transparent),0 0 0 1px ${RULE}}
.apn-tab:focus-visible{outline:2px solid ${ACCENT};outline-offset:1px}

/* ---------- 2. The page outline ---------- */
.apo{display:grid;gap:10px;font-family:var(--si-body);color:${INK}}
.apo *{box-sizing:border-box}
.apo-head{display:grid;gap:2px;padding:2px 2px 0}
.apo-title{margin:0;font-family:var(--si-display);font-size:18px;line-height:1.2;color:${INK};overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.apo-sub{margin:0;font-size:12.5px;color:${MUTED}}
.apo-note{margin:0;padding:12px;border:1px dashed ${RULE};border-radius:10px;font-size:13px;line-height:1.45;color:${MUTED};background:${PAPER}}
.apo-list{list-style:none;margin:0;padding:0;display:grid}
.apo-gap{position:relative;height:14px;display:flex;align-items:center;justify-content:center}
.apo-gap::before{content:"";position:absolute;left:8px;right:8px;top:50%;height:2px;border-radius:2px;background:${ACCENT};opacity:0;transition:opacity .12s ease}
.apo-gap__btn{position:relative;z-index:1;display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 9px;border:1px solid ${ACCENT};border-radius:999px;background:${CARD};color:${ACCENT};font:600 12px/1 var(--si-body);cursor:pointer;opacity:0;transform:scale(.92);transition:opacity .12s ease,transform .12s ease}
.apo-gap__btn svg{font-size:15px}
.apo-gap:hover::before,.apo-gap:focus-within::before{opacity:.5}
.apo-gap:hover .apo-gap__btn,.apo-gap__btn:focus-visible{opacity:1;transform:none}
.apo-gap__btn:focus-visible{outline:2px solid ${ACCENT};outline-offset:2px}
.apo-gap[data-drop=true]::before{opacity:1;height:3px}
@media (hover:none){.apo-gap{height:30px}.apo-gap__btn{opacity:1;transform:none}}

.apo-row{position:relative;display:flex;align-items:center;gap:8px;padding:6px 4px 6px 2px;border:1px solid ${RULE};border-radius:10px;background:${CARD};transition:border-color .12s ease,box-shadow .12s ease}
.apo-row:hover{border-color:color-mix(in srgb, ${ACCENT} 45%, ${RULE})}
.apo-row[data-active=true]{border-color:${ACCENT};box-shadow:0 0 0 1px ${ACCENT},0 4px 14px color-mix(in srgb,var(--si-ink) 12%,transparent);background:${PAPER}}
.apo-row[data-dragging=true]{opacity:.45}
.apo-row[data-busy=true]{opacity:.6;pointer-events:none}
.apo-handle{flex:none;display:grid;place-items:center;width:20px;height:36px;border:0;padding:0;background:none;color:${MUTED};font-size:18px;cursor:grab;border-radius:6px}
.apo-handle:active{cursor:grabbing}
.apo-handle:hover{color:${INK};background:${WASH}}
.apo-open{container-type:inline-size;flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:10px;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;border-radius:8px}
.apo-open:focus-visible{outline:2px solid ${ACCENT};outline-offset:3px}
.apo-thumb{flex:none;display:block;width:60px;aspect-ratio:3/2;border-radius:6px;overflow:hidden;background:${WASH};box-shadow:inset 0 0 0 1px ${RULE}}
.apo-thumb img{display:block;width:100%;height:100%;object-fit:cover;object-position:top center}
.apo-thumb--icon{display:grid;place-items:center;font-size:20px;color:${MUTED};background:${TINT}}
/* A narrow outline gives up the picture, not the name. */
@container (max-width:170px){.apo-thumb{display:none}}
.apo-words{min-width:0;display:grid;gap:2px}
.apo-name{font-size:13.5px;font-weight:600;line-height:1.25;color:${INK};overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.apo-name--empty{color:${MUTED};font-style:italic;font-weight:500}
/* a section hidden from visitors: muted, with a Hidden tag */
.apo-row[data-hidden=true] .apo-thumb,.apo-row[data-hidden=true] .apo-name{opacity:.5}
.apo-tag{display:inline-block;margin-right:6px;padding:0 7px;border-radius:999px;background:${TINT};border:1px solid ${RULE};color:${INK};font-size:11.5px;font-weight:700;line-height:1.5}
.apo-kind{font-size:12px;line-height:1.3;color:${MUTED};overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.apo-more{flex:none}
.apo-confirm{display:grid;gap:8px;padding:10px;border:1px solid ${ACCENT};border-radius:10px;background:${PAPER};font-size:13px;line-height:1.4}
.apo-confirm__actions{display:flex;gap:8px;flex-wrap:wrap}
.apo-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:34px;padding:0 12px;border:1px solid ${RULE};border-radius:var(--si-r-sm);background:${CARD};color:${INK};font:600 13px/1 var(--si-body);cursor:pointer}
.apo-btn:hover{border-color:${ACCENT}}
.apo-btn:focus-visible{outline:2px solid ${ACCENT};outline-offset:2px}
.apo-btn--danger{background:${ACCENT};border-color:${ACCENT};color:var(--si-on-accent)}
.apo-btn--danger:hover{filter:brightness(.94)}
.apo-end{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;min-height:42px;border:1.5px dashed color-mix(in srgb, ${ACCENT} 55%, ${RULE});border-radius:10px;background:transparent;color:${ACCENT};font:600 14px/1 var(--si-body);cursor:pointer}
.apo-end svg{font-size:18px}
.apo-end:hover{background:${TINT};border-style:solid}
.apo-end:focus-visible{outline:2px solid ${ACCENT};outline-offset:2px}

/* ---------- 3. The toolbar ---------- */
.apt{flex:1 1 0;min-width:0;width:100%;container-type:inline-size;border-bottom:1px solid ${RULE};background:${PAPER};font-family:var(--si-body);color:${INK}}
.apt-bar{display:flex;align-items:center;gap:8px;min-height:52px;padding:7px 10px}
.apt-group{display:flex;align-items:center;gap:6px;min-width:0}
.apt-grow{flex:1 1 auto}
.apt-icon{display:grid;place-items:center;flex:none;width:36px;height:36px;border:1px solid transparent;border-radius:999px;background:transparent;color:${MUTED};font-size:20px;cursor:pointer}
.apt-icon:hover{color:${INK};background:${WASH}}
.apt-icon[aria-pressed=true]{color:${INK};background:${WASH};border-color:${RULE}}
.apt-icon:focus-visible,.apt-page:focus-visible,.apt-seg__btn:focus-visible,.apt-open:focus-visible,.apt-edit:focus-within{outline:2px solid ${ACCENT};outline-offset:2px}
.apt-page{display:inline-flex;align-items:center;gap:8px;min-width:0;max-width:280px;height:38px;padding:0 10px 0 12px;border:1px solid ${RULE};border-radius:var(--si-r-sm);background:${CARD};color:${INK};font:600 14px/1 var(--si-body);cursor:pointer}
.apt-page:hover{border-color:${ACCENT}}
.apt-page__label{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${MUTED}}
.apt-page__name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.apt-page svg{flex:none;font-size:18px;color:${MUTED}}
.apt-seg{display:inline-flex;padding:3px;gap:2px;border:1px solid ${RULE};border-radius:999px;background:${WASH}}
.apt-seg__btn{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 12px;border:0;border-radius:999px;background:transparent;color:${MUTED};font:600 13px/1 var(--si-body);cursor:pointer;white-space:nowrap}
.apt-seg__btn svg{font-size:18px}
.apt-seg__btn:hover{color:${INK}}
.apt-seg__btn[aria-pressed=true]{background:${CARD};color:${INK};box-shadow:0 1px 2px color-mix(in srgb,var(--si-ink) 18%,transparent),0 0 0 1px ${RULE}}
.apt-edit{display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 12px 0 10px;border:1px solid ${RULE};border-radius:var(--si-r-sm);background:${CARD};font:600 13px/1 var(--si-body);color:${INK};cursor:pointer;white-space:nowrap;user-select:none}
.apt-edit[data-on=true]{border-color:color-mix(in srgb, ${ACCENT} 50%, ${RULE})}
.apt-switch{position:relative;flex:none;width:34px;height:20px;border-radius:999px;background:${RULE};transition:background .15s ease}
.apt-switch::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--si-card);box-shadow:0 1px 2px rgba(0,0,0,.25);transition:transform .15s ease}
.apt-edit[data-on=true] .apt-switch{background:${ACCENT}}
.apt-edit[data-on=true] .apt-switch::after{transform:translateX(14px)}
.apt-edit input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}
.apt-open{display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 14px;border:1px solid ${ACCENT};border-radius:var(--si-r-sm);background:${ACCENT};color:var(--si-on-accent);font:600 13.5px/1 var(--si-body);text-decoration:none;white-space:nowrap;cursor:pointer}
.apt-open svg{font-size:17px}
.apt-open:hover{filter:brightness(.94)}
.apt-open[aria-disabled=true]{background:${CARD};border-color:${RULE};color:${MUTED};cursor:default;filter:none}
.apt-busy{animation:apt-spin 1s linear infinite}
@keyframes apt-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.apt-busy{animation:none}}
/* A narrow preview keeps every label: the controls move onto a second line first,
   and only a very narrow one (a phone-sized panel) drops words for icons. */
@container (max-width:700px){
  .apt-bar{flex-wrap:wrap;row-gap:6px}
  .apt-grow{display:none}
  /* Row one: the page switcher and Open. Row two: size, Edit mode, reload. */
  .apt-group--end{display:contents}
  .apt-open{order:1;margin-left:auto}
  .apt-bar::after{content:"";order:2;flex-basis:100%;height:0}
  .apt-seg,.apt-edit,.apt-group--end > .apt-icon{order:3}
}
@container (max-width:480px){.apt-group--end > .apt-icon{order:1;margin-left:auto}.apt-open{margin-left:0}.apt-page__label,.apt-open__words{display:none}.apt-open{padding:0 11px}.apt-page{max-width:200px}}
@container (max-width:360px){.apt-seg__words{display:none}.apt-seg__btn{padding:0 9px}}

/* ---------- 4. The phone view ---------- */
${PREVIEW}[data-si-viewport=mobile] div:has(> iframe){background:${WASH} !important;padding:20px 12px !important}
${PREVIEW}[data-si-viewport=mobile] iframe{
  width:${PHONE_WIDTH}px !important;max-width:calc(100% - ${BEZEL * 2}px) !important;
  height:min(${PHONE_HEIGHT}px, calc(100% - ${BEZEL * 2}px)) !important;
  box-sizing:content-box !important;border:${BEZEL}px solid ${INK} !important;border-radius:40px !important;
  background:var(--si-card) !important;box-shadow:0 18px 50px color-mix(in srgb,var(--si-ink) 22%,transparent),0 0 0 1px ${RULE} !important;
}

/* The outline needs room for a thumbnail and two lines of words; Sanity sizes the panel by share of the window. */
@media (min-width:1200px){${NAVIGATOR}{min-width:320px}}
/* Where three panels do not fit, Sanity takes the whole shortfall from the editor (235px at a 1084px window).
   It keeps enough to work in, and the page and the outline share what is left. */
@media (min-width:900px){${CONTENT}{min-width:320px}}

/* ---------- 5. The section editor, wide, beside the preview ---------- */
@media (min-width:900px){
  body:has(${CONTENT} [data-section-editor]) ${CONTENT}{flex:0 0 clamp(560px, 52%, 780px) !important}
  body:has(${CONTENT} [data-section-editor]) ${NAVIGATOR}{display:none !important}
  body:has(${CONTENT} [data-section-editor]) ${NAVIGATOR} + div{display:none !important}
  /* The wide section editor (sectionEditor.css.ts, part 4) is a fixed layer over the whole editing
     area. Here it fills the widened right panel instead, so the page stays in view beside it. */
  ${CONTENT}{position:relative}
  ${CONTENT} [data-ui="Dialog"]:has([data-section-editor]){
    position:absolute !important;top:0 !important;left:0 !important;right:0 !important;bottom:0 !important;
    width:100% !important;height:100% !important;padding:0 !important;z-index:20 !important;background:transparent !important;
  }
  ${CONTENT} [data-ui="Dialog"]:has([data-section-editor]) [data-ui="DialogCard"]{
    width:100% !important;max-width:none !important;height:100% !important;max-height:none !important;
    border-radius:0 !important;box-shadow:none !important;
  }
}
`;

let inserted = false;

/** Puts the sheet into <head> once, however many components ask. */
export function usePreviewStyles(): void {
  useInsertionEffect(() => {
    if (inserted || typeof document === 'undefined') return;
    if (document.getElementById('ncs-studio-preview-css')) {
      inserted = true;
      return;
    }
    const el = document.createElement('style');
    el.id = 'ncs-studio-preview-css';
    el.textContent = atScale(CSS);
    document.head.appendChild(el);
    inserted = true;
  }, []);
}
