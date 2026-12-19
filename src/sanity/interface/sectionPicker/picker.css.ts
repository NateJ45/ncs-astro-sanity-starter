// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// The "Add a section" dialog and the section list's card rows: one stylesheet
// =============================================================================
// Put into <head> once (useSectionPickerStyles). Everything is scoped to the
// .asp- (the dialog) and .slc- (the card rows and the "+ Add a section here"
// lines) classes, so nothing leaks into the rest of the Studio. Colors are the
// --si-* variables (ui/vars.ts), so both color schemes follow the brand; the
// headings use the Studio's display font through the kit's --ui-display (the
// dialog sits inside a KitScope).
// =============================================================================

import { atScale } from '../ui/vars';
import { useInsertionEffect } from 'react';

const ACCENT = 'var(--si-accent)';
const ACCENT_DARK = 'var(--si-accent-dark)';
const INK = 'var(--si-ink)';
const MUTED = 'var(--si-muted)';
const PAPER = 'var(--si-ground)';
const CARD = 'var(--si-card)';
const TINT = 'var(--si-tint)';
const RULE = 'var(--si-rule)';
const WASH = 'var(--si-soft)';

/** Phones and narrow windows get the full-screen sheet with one column. */
export const NARROW = '(max-width: 719px)';

const CSS = `
/* ---- the dialog ------------------------------------------------------ */
.asp{display:grid;grid-template-columns:212px minmax(0,1fr);width:100%;height:100%;min-height:0;color:${INK};background:${PAPER}}
.asp *{box-sizing:border-box}
.asp__side{display:flex;flex-direction:column;gap:2px;padding:16px 12px;border-right:1px solid ${RULE};overflow:auto;background:${CARD}}
.asp__side h3{margin:14px 10px 6px;font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${MUTED}}
.asp__cat{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-height:36px;padding:7px 10px;border:0;border-radius:8px;background:none;color:${INK};font:inherit;font-size:14px;text-align:left;cursor:pointer}
.asp__cat:hover{background:${WASH}}
.asp__cat[aria-current=true]{background:${ACCENT};color:var(--si-on-accent);font-weight:650}
.asp__cat:focus-visible{outline:3px solid ${ACCENT};outline-offset:1px}
.asp__count{font-size:12px;font-variant-numeric:tabular-nums;opacity:.7}
.asp__main{display:flex;flex-direction:column;min-width:0;min-height:0}
.asp__bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:16px 20px 12px;border-bottom:1px solid ${RULE};background:${PAPER}}
.asp__search{position:relative;flex:1 1 260px;min-width:0}
.asp__search input{width:100%;height:44px;padding:0 14px 0 40px;border:1px solid ${RULE};border-radius:10px;background:${CARD};color:${INK};font:inherit;font-size:16px}
.asp__search input::placeholder{color:${MUTED}}
.asp__search input:focus{outline:3px solid ${ACCENT};outline-offset:0;border-color:${ACCENT}}
.asp__search svg{position:absolute;left:12px;top:50%;transform:translateY(-50%);width:20px;height:20px;color:${MUTED};pointer-events:none}
.asp__select{display:none;width:100%;height:44px;padding:0 12px;border:1px solid ${RULE};border-radius:10px;background:${CARD};color:${INK};font:inherit;font-size:16px}
.asp__select:focus{outline:3px solid ${ACCENT};outline-offset:0}
.asp__where{flex-basis:100%;margin:0;font-size:13.5px;color:${MUTED}}
.asp__scroll{flex:1;min-height:0;overflow:auto;padding:18px 20px 28px}
.asp__heading{display:flex;align-items:baseline;gap:10px;margin:0 0 4px;font-family:var(--ui-display);font-weight:var(--ui-display-weight);font-size:24px;line-height:1.15;color:${INK}}
.asp__lead{margin:0 0 16px;font-size:14px;color:${MUTED};max-width:60ch}
.asp__grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px}
.asp__card{display:flex;flex-direction:column;align-items:stretch;gap:0;padding:0;border:1px solid ${RULE};border-radius:12px;background:${CARD};color:${INK};font:inherit;text-align:left;cursor:pointer;overflow:hidden;transition:border-color .12s ease,box-shadow .12s ease,transform .12s ease}
.asp__card:hover{border-color:${ACCENT};box-shadow:0 6px 18px color-mix(in srgb,var(--si-ink) 14%,transparent)}
.asp__card:focus-visible{outline:3px solid ${ACCENT};outline-offset:2px;border-color:${ACCENT}}
.asp__card:active{transform:translateY(1px)}
.asp__pic{position:relative;display:block;aspect-ratio:3/2;background:${PAPER};border-bottom:1px solid ${RULE};overflow:hidden}
.asp__pic-inner{display:block;width:100%;height:100%}
.asp__pic-inner img{display:block;width:100%;height:100%;object-fit:contain;object-position:center}
.asp__pic-inner--icon{display:grid;place-items:center;color:${ACCENT};font-size:44px;background:${TINT}}
.asp__why{position:absolute;left:8px;top:8px;padding:3px 9px;border-radius:999px;background:${CARD};color:${ACCENT_DARK};font-size:12px;font-weight:650;box-shadow:0 1px 3px rgba(0,0,0,.12)}
.asp__text{display:flex;flex-direction:column;gap:4px;padding:12px 14px 14px}
.asp__name{font-size:15.5px;font-weight:700;line-height:1.25}
.asp__use{font-size:13.5px;line-height:1.4;color:${MUTED}}
.asp__group{margin-top:28px}
.asp__group:first-child{margin-top:0}
.asp__empty{padding:28px 4px;color:${MUTED};font-size:15px;max-width:52ch}
.asp__empty strong{color:${INK}}
/* saved sections */
/* a saved section shows its first section's picture cleanly, with a small "+N more" badge */
.asp__strip{display:block;position:relative;height:100%;padding:8px;background:${WASH}}
.asp__strip-pic{display:block;width:100%;height:100%;border-radius:6px;overflow:hidden;background:${TINT}}
.asp__strip-pic img{display:block;width:100%;height:100%;object-fit:contain;object-position:center;background:${PAPER}}
.asp__strip-pic--icon{display:grid;place-items:center;color:${ACCENT};font-size:28px}
.asp__more{position:absolute;right:14px;bottom:14px;padding:3px 9px;border-radius:999px;background:${INK};color:var(--si-on-accent);font-size:12px;font-weight:650;line-height:1.3}
.asp__saved{display:flex;flex-direction:column;border:1px solid ${RULE};border-radius:12px;background:${CARD};overflow:hidden}
.asp__saved[data-blocked=true]{opacity:.62}
.asp__actions{display:flex;flex-wrap:wrap;gap:8px;padding:0 14px 14px}
.asp__btn{min-height:40px;padding:8px 14px;border-radius:9px;border:1px solid ${ACCENT};background:${ACCENT};color:var(--si-on-accent);font:inherit;font-size:14px;font-weight:650;cursor:pointer}
.asp__btn:hover{background:${ACCENT_DARK};border-color:${ACCENT_DARK}}
.asp__btn--ghost{background:${CARD};color:${ACCENT}}
.asp__btn--ghost:hover{background:${TINT};color:${ACCENT_DARK}}
.asp__btn:disabled{opacity:.5;cursor:not-allowed}
.asp__btn:focus-visible{outline:3px solid ${ACCENT};outline-offset:2px}
.asp__note{padding:0 14px 12px;margin:0;font-size:13px;color:${MUTED}}
@media ${NARROW}{
  .asp{grid-template-columns:minmax(0,1fr);width:100vw;height:100%;min-height:0}
  .asp__side{display:none}
  .asp__select{display:block}
  .asp__bar{padding:12px 14px 10px;gap:8px}
  .asp__scroll{padding:14px 14px 32px}
  .asp__grid{grid-template-columns:minmax(0,1fr);gap:14px}
  .asp__heading{font-size:21px}
}
/* The layer covers the editing area (useWideDialog measures it; the whole window until then), because Sanity
   draws it inside the document pane, which can be narrow or short. The page is dimmed behind it. */
[data-asp-dialog]{position:fixed!important;top:var(--ase-top,0px)!important;left:var(--ase-left,0px)!important;right:auto!important;bottom:auto!important;width:var(--ase-width,100vw)!important;height:var(--ase-height,100vh)!important;z-index:30000!important;padding:20px;align-items:center!important;justify-content:center!important;background:color-mix(in srgb,${INK} 36%,transparent)}
/* The dialog has one size on a computer, min(1120px, 94vw) by min(86vh, 860px), so more previews show at once.
   Sanity UI's card is stretched to it and only the picture area scrolls. */
[data-asp-dialog] [data-ui="DialogCard"] > [data-ui="Card"]{flex:1 1 auto;width:100%;height:100%;min-height:0}
[data-asp-dialog] [data-ui="DialogCard"] > [data-ui="Card"] > [data-ui="Flex"]{flex:1 1 auto;width:100%;height:100%;min-height:0}
[data-asp-dialog] [data-ui="DialogContent"]{flex:1 1 0;min-height:0;overflow:hidden!important}
[data-asp-dialog] [data-ui="DialogContent"] > *{height:100%}
@media (min-width:720px){
  [data-asp-dialog] [data-ui="DialogCard"]{width:min(1120px,94vw)!important;max-width:100%!important;height:min(86vh,860px)!important;max-height:100%!important;min-height:0!important}
}
/* the full-screen sheet on a phone: Sanity UI's dialog card, made edge to edge */
@media ${NARROW}{
  [data-asp-dialog]{top:0!important;left:0!important;width:100vw!important;height:100vh!important;height:100dvh!important}
  [data-asp-dialog] [data-ui="DialogCard"]{width:100vw!important;max-width:none!important;height:100%!important;max-height:none!important;border-radius:0!important}
  [data-asp-dialog] [data-ui="DialogCard"] > [data-ui="Card"]{height:100%;max-height:none;border-radius:0}
  [data-asp-dialog]{padding:0!important}
}

/* ---- the section list: card rows and "+ Add a section here" --------- */
.slc-row{display:flex;align-items:center;gap:14px;min-width:0;padding:4px 2px}
.slc-thumb{flex:none;width:96px;aspect-ratio:3/2;border-radius:8px;overflow:hidden;background:${PAPER};border:1px solid ${RULE}}
.slc-thumb img{display:block;width:100%;height:100%;object-fit:contain;object-position:center}
.slc-thumb--icon{display:grid;place-items:center;color:${ACCENT};font-size:26px;background:${TINT}}
.slc-text{display:flex;flex-direction:column;gap:3px;min-width:0}
.slc-title{font-size:15px;font-weight:650;line-height:1.3;color:${INK};overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.slc-title--empty{font-weight:500;font-style:italic;color:${MUTED}}
.slc-meta{font-size:13px;color:${MUTED};overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.slc-warn{display:flex;align-items:flex-start;gap:7px;font-size:13px;line-height:1.35;color:${INK}}
.slc-warn::before{content:"";flex:none;width:9px;height:9px;margin-top:4px;border-radius:50%;background:var(--si-warn-fg)}
.slc-warn[data-level=error]::before{background:var(--si-alert-bg)}
.slc-add{position:relative;display:flex;justify-content:center;height:30px;margin:-2px 0 2px}
.slc-add::before{content:"";position:absolute;left:8px;right:8px;top:50%;border-top:1px dashed ${RULE};transition:border-color .12s ease}
.slc-add button{position:relative;display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 12px;border:1px solid ${RULE};border-radius:999px;background:${CARD};color:${MUTED};font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;opacity:.75;transition:opacity .12s ease,color .12s ease,border-color .12s ease}
.slc-add:hover::before,.slc-add:focus-within::before{border-top-color:${ACCENT}}
.slc-add button:hover,.slc-add button:focus-visible{opacity:1;color:${ACCENT};border-color:${ACCENT}}
.slc-add button:focus-visible{outline:3px solid ${ACCENT};outline-offset:2px}
.slc-add svg{width:15px;height:15px}
.slc-end{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:52px;padding:10px 16px;border:1.5px dashed ${ACCENT};border-radius:12px;background:${CARD};color:${ACCENT};font:inherit;font-size:15px;font-weight:700;cursor:pointer}
.slc-full{margin:0;padding:10px 16px;color:${MUTED};font-size:14px;line-height:1.5;text-align:center}
.slc-end:hover{background:${TINT};color:${ACCENT_DARK}}
.slc-end:focus-visible{outline:3px solid ${ACCENT};outline-offset:2px}
.slc-end svg{width:20px;height:20px}
/* Move up and Move down beside a row */
.slc-item{display:flex;align-items:stretch;gap:8px}
.slc-item__row{flex:1 1 auto;min-width:0}
.slc-move{flex:none;display:flex;flex-direction:column;gap:4px;justify-content:center}
.slc-move button{display:grid;place-items:center;width:40px;height:40px;padding:0;border:1px solid ${RULE};border-radius:10px;background:${CARD};color:${INK};font-size:20px;cursor:pointer}
.slc-move button:hover:not(:disabled){border-color:${ACCENT};color:${ACCENT}}
.slc-move button:focus-visible{outline:3px solid ${ACCENT};outline-offset:2px}
.slc-move button:disabled{opacity:.35;cursor:default}
.slc-move svg{width:22px;height:22px}
@media (min-width:720px){.slc-move{flex-direction:row;align-items:center}.slc-move button{width:36px;height:36px}}
/* Hide from visitors beside a row, and the muted look of a hidden one */
.slc-hide{flex:none;display:flex;align-items:center}
.slc-hide button{display:grid;place-items:center;width:40px;height:40px;padding:0;border:1px solid ${RULE};border-radius:10px;background:${CARD};color:${INK};cursor:pointer}
.slc-hide button:hover{border-color:${ACCENT};color:${ACCENT}}
.slc-hide button:focus-visible{outline:3px solid ${ACCENT};outline-offset:2px}
.slc-hide button[aria-pressed=true]{background:${TINT};border-color:${ACCENT};color:${ACCENT_DARK}}
.slc-hide svg{width:22px;height:22px}
@media (min-width:720px){.slc-hide button{width:36px;height:36px}}
.slc-row[data-hidden=true] .slc-thumb,.slc-row[data-hidden=true] .slc-title{opacity:.5}
.slc-tag{display:inline-block;margin-right:8px;padding:1px 8px;border-radius:999px;background:${TINT};border:1px solid ${RULE};color:${INK};font-size:12px;font-weight:700;line-height:1.5;vertical-align:1px}
@media (hover:none){.slc-add button{opacity:1}}
/* A narrow list, measured on the LIST and not the window: a phone, or the editor beside the live
   preview on a laptop. The words get the full width, and the buttons a line of their own under them.
   Move up and Move down replace dragging, so the handle goes. */
.slc-cell{container-type:inline-size}
@container (max-width:479px){
  .slc-thumb{width:72px}
  .slc-row{gap:10px}
  .slc-item{flex-wrap:wrap;row-gap:6px}
  .slc-item__row{flex:1 1 100%}
  .slc-move{flex-direction:row;margin-left:auto}
  .slc-item [data-ui="DragHandleButton"]{display:none}
  .slc-title{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
}
/* Very narrow: the name matters more than the picture. */
@container (max-width:299px){
  .slc-thumb{display:none}
  .slc-meta{white-space:normal}
}
@media ${NARROW}{
  .slc-add{height:46px}
  .slc-add button{height:40px;padding:0 16px;font-size:14px}
}
`;

/** Puts the stylesheet into <head> once, however many rows and dialogs use it. */
export function useSectionPickerStyles() {
  useInsertionEffect(() => {
    if (typeof document === 'undefined') return;
    const id = 'ncs-studio-section-picker-css';
    const el =
      (document.getElementById(id) as HTMLStyleElement | null) ?? document.createElement('style');
    if (!el.id) {
      el.id = id;
      document.head.appendChild(el);
    }
    const css = atScale(CSS);
    if (el.textContent !== css) el.textContent = css;
  }, []);
}
