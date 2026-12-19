// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// The Studio frame's CSS (Shell.tsx), drawn once in a <style> tag
// =============================================================================
// Scoped to [data-si-shell] or the .ash- classes the frame draws, so nothing leaks
// into the site or another workspace. Every color and font is a --si-* variable
// (ui/vars.ts). The menu's shape comes from data attributes on the shell:
//
//   data-marker    bar | fill | outline    how the open screen is marked
//   data-headings  caps | plain | none     the group headings
//   data-density   roomy | compact
// =============================================================================

const W = '[data-si-shell][data-wide]';

export const SHELL_CSS = `
[data-si-shell]{display:flex;height:100%;min-height:0;width:100%;max-width:100vw;overflow-x:clip}
[data-si-shell] > .si-shell__main{flex:1 1 auto;min-width:0;height:100%;display:flex;flex-direction:column}
[data-si-shell] > .si-shell__main > *{flex:1 1 auto;min-height:0}

/* ---------- "Start from" (StartFrom.tsx) ---------- */
.ash-start{list-style:none;margin:0;padding:12px;display:grid;gap:4px;font-family:var(--si-body)}
.ash-start a{display:grid;gap:2px;padding:10px 12px;border-radius:var(--si-r-sm);border:1px solid transparent;color:var(--si-ink);text-decoration:none;font-size:15px;line-height:1.4}
.ash-start a:hover{background:var(--si-soft)}
.ash-start a:focus-visible{outline:2px solid var(--si-ring);outline-offset:-2px}
.ash-start strong{font-weight:600}
.ash-start span{font-size:13.5px;color:var(--si-muted)}

/* ---------- The rail ---------- */
.ash-rail{
  --ash-ink:var(--si-rail-ink);
  --ash-muted:color-mix(in srgb, var(--si-rail-ink) 70%, transparent);
  --ash-label:var(--si-rail-mark);
  --ash-title:color-mix(in srgb, var(--si-rail-ink) 52%, transparent);
  --ash-selected:color-mix(in srgb, var(--si-rail-ink) 11%, transparent);
  --ash-hover:color-mix(in srgb, var(--si-rail-ink) 8%, transparent);
  --ash-current:var(--si-accent);
  --ash-rule:color-mix(in srgb, var(--si-rail-ink) 12%, transparent);
  flex:none;width:var(--si-menu-width);height:100%;display:flex;flex-direction:column;
  background:var(--si-menu-texture),var(--si-rail);color:var(--ash-ink);font-family:var(--si-body);
  border-right:1px solid var(--si-rail-edge);
}
.ash-brand{display:flex;align-items:center;gap:12px;padding:20px 18px 18px;text-decoration:none;color:inherit;border-bottom:1px solid var(--ash-rule)}
.ash-brand:focus-visible{outline:2px solid var(--ash-label);outline-offset:-4px;border-radius:var(--si-r-sm)}
.ash-brand__mark{flex:none;width:40px;height:40px;border-radius:50%;background:var(--si-card);display:grid;place-items:center;overflow:hidden}
.ash-brand__mark img{width:31px;height:31px;display:block;object-fit:contain}
.ash-brand__mark--square{border-radius:8px}
.ash-brand__mark--plain{border-radius:0;background:none}
.ash-brand__mark--plain img{width:40px;height:40px}
/* The site's own lockup (menu.brand) brings its own space and ground. */
.ash-brand--own{display:block;padding:0}
[data-collapsed] .ash-brand--own{display:flex;padding:18px 0 16px}
[data-wide][data-icons="off"]:not([data-collapsed]) .ash-rail__scroll .ash-item__icon{display:none}
.ash-brand__words{display:grid;gap:4px;min-width:0}
.ash-brand__name{font-family:var(--si-display);font-size:clamp(18px,calc(var(--si-menu-width) / 11),25px);font-weight:var(--si-heading-weight);line-height:1.1;overflow-wrap:anywhere;color:var(--ash-ink)}
.ash-brand__lead{font-family:var(--si-display);font-size:9.5px;line-height:1;letter-spacing:.12em;text-transform:uppercase;white-space:nowrap;color:var(--ash-title)}

.ash-rail__scroll{flex:1 1 auto;min-height:0;overflow:hidden auto;padding:14px 12px 12px;scrollbar-width:thin;scrollbar-color:var(--ash-rule) transparent}
.ash-rail__foot{flex:none;padding:10px 12px 16px;border-top:1px solid var(--ash-rule);display:grid;gap:12px}

/* ---------- The list (rail and phone drawer) ---------- */
.ash-nav{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;font-family:var(--si-body)}
.ash-group{display:grid;grid-template-columns:minmax(0,1fr);gap:2px}
.ash-group__title{padding:0 12px 6px;font-size:11px;font-weight:650;letter-spacing:.08em;text-transform:uppercase;color:var(--ash-title)}
.ash-item{display:flex;align-items:center;gap:12px;min-height:38px;padding:0 12px;border-radius:8px;text-decoration:none;color:var(--ash-muted);font-size:14.5px;font-weight:500;line-height:1.25;transition:background-color .15s ease,color .15s ease}
.ash-item:hover{color:var(--ash-ink)}
.ash-item:hover{background:var(--ash-hover)}
.ash-item:focus-visible{outline:2px solid var(--ash-label);outline-offset:-2px}
/* One column that may shrink, so a long name cuts short instead of pushing the counts out. */
.ash-nav,.ash-group,.ash-subs{grid-template-columns:minmax(0,1fr)}
/* The current screen: a quiet lift and a marker, not a solid block. */
.ash-item[aria-current="page"]{background:var(--ash-selected);color:var(--ash-ink);font-weight:600;box-shadow:inset 3px 0 0 var(--ash-label)}
.ash-item__icon{flex:none;width:20px;height:20px;display:grid;place-items:center;font-size:20px;opacity:.9}
.ash-item__icon svg{width:20px;height:20px}
.ash-item__label{flex:1 1 auto;min-width:0}
.ash-item__trail{flex:none;font-size:18px;opacity:.6;display:grid}
/* The other markers: a solid fill, or an outline. */
[data-marker="fill"] .ash-item[aria-current="page"]{background:var(--ash-label);color:var(--si-rail);box-shadow:none}
[data-marker="fill"] .ash-item[aria-current="page"] .ash-item__time{color:inherit}
[data-marker="outline"] .ash-item[aria-current="page"]{background:none;box-shadow:inset 0 0 0 1.5px var(--ash-label)}
button.ash-group__title{display:flex;align-items:center;gap:6px;width:100%;min-height:32px;padding-bottom:0;border:0;border-radius:8px;background:none;font-family:inherit;text-align:left;cursor:pointer}
button.ash-group__title:hover{color:var(--ash-ink)}
button.ash-group__title:focus-visible{outline:2px solid var(--ash-label);outline-offset:-2px}
.ash-fold__chev{margin-left:auto;font-size:16px;transition:transform .15s ease}
[aria-expanded="false"]>.ash-fold__chev{transform:rotate(-90deg)}
.ash-fold__dot{flex:none;width:7px;height:7px;border-radius:50%;background:var(--ash-label)}
@media (prefers-reduced-motion:reduce){.ash-fold__chev{transition:none}}
/* Folded to icons, the menu shows every group: there is no heading left to press. */
[data-collapsed] button.ash-group__title{min-height:0;pointer-events:none}
[data-collapsed] .ash-fold__chev,[data-collapsed] .ash-fold__dot{display:none}
[data-wide]:not([data-collapsed]) .ash-group[data-closed] > :not(.ash-group__title),.ash-nav--drawer .ash-group[data-closed] > :not(.ash-group__title){display:none}
[data-headings="plain"] .ash-group__title{font-size:13px;letter-spacing:0;text-transform:none;font-weight:600}
[data-headings="none"] .ash-group__title{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip:rect(0 0 0 0)}
[data-headings="none"] .ash-group + .ash-group{border-top:1px solid var(--ash-rule);padding-top:12px}
[data-wide][data-density="compact"] .ash-nav{gap:10px}
[data-wide][data-density="compact"] .ash-item{min-height:32px;font-size:14px}
[data-wide][data-density="compact"] .ash-item--sub,[data-wide][data-density="compact"] .ash-group--recent .ash-item{min-height:29px;font-size:13.5px}
/* Counts beside a label: alert (new messages) in the accent, quiet (drafts) in the rail's tint. */
.ash-badge{flex:none;min-width:22px;height:22px;padding:0 7px;border-radius:999px;display:grid;place-items:center;font-size:12.5px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums}
.ash-badge--alert{background:var(--ash-current);color:var(--si-on-accent)}
.ash-badge--quiet{background:color-mix(in srgb, var(--ash-ink) 14%, transparent);color:var(--ash-ink)}
.ash-item[aria-current="page"] .ash-badge{background:var(--si-card);color:var(--ash-current)}
/* Recently edited: one line each, the time at the right edge. */
.ash-group--recent .ash-item{min-height:36px;font-size:14.5px;font-weight:400;color:var(--ash-muted)}
.ash-group--recent .ash-item:hover{color:var(--ash-ink)}
.ash-group--recent .ash-item__label{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ash-group--recent .ash-item__icon{font-size:20px;opacity:.85}
.ash-item__draft{color:var(--ash-label);font-size:13px}
.ash-item__time{flex:none;font-size:12.5px;color:var(--ash-muted);font-variant-numeric:tabular-nums}
.ash-subs{display:grid;gap:1px;margin:2px 0 6px 23px;padding-left:12px;border-left:1px solid var(--ash-rule)}
.ash-item--sub{min-height:34px;padding:0 10px;font-size:14.5px;font-weight:400;color:var(--ash-muted)}
.ash-item--sub:hover{color:var(--ash-ink)}
.ash-item--sub[aria-current="page"]{background:var(--ash-hover);color:var(--ash-ink);font-weight:600;box-shadow:inset 3px 0 0 var(--ash-label)}
@media (prefers-reduced-motion:reduce){.ash-item{transition:none}}

/* ---------- Collapse (wide screens): the button, then the icons-only rail ---------- */
.ash-rail{transition:width .18s ease}
.ash-collapse{display:flex;align-items:center;gap:12px;width:100%;min-height:38px;padding:0 12px;border:0;border-radius:var(--si-r-sm);background:none;color:var(--ash-muted);font:inherit;font-size:14px;font-weight:500;cursor:pointer;text-align:left}
.ash-collapse:hover{background:var(--ash-hover);color:var(--ash-ink)}
.ash-collapse:focus-visible{outline:2px solid var(--ash-ink);outline-offset:-2px}
.ash-collapse__icon{flex:none;width:22px;height:22px;display:grid;place-items:center;font-size:20px}
.ash-collapse__icon svg{width:20px;height:20px}
.ash-collapse__label{flex:1 1 auto}
.ash-collapse__keys{font:inherit;font-size:11.5px;color:var(--ash-muted);opacity:.8}
.ash-shortcuts{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:32px;padding:0 12px;border:0;border-radius:var(--si-r-sm);background:none;color:var(--ash-muted);font:inherit;font-size:13px;font-weight:500;cursor:pointer;text-align:left}
.ash-shortcuts:hover{background:var(--ash-hover);color:var(--ash-ink)}
.ash-shortcuts:focus-visible{outline:2px solid var(--ash-ink);outline-offset:-2px}
.ash-shortcuts__key{font:inherit;font-size:11.5px;min-width:20px;text-align:center;padding:0 5px;border-radius:5px;border:1px solid var(--ash-rule);opacity:.85}
[data-collapsed] .ash-shortcuts{display:none}
/* Keyboard shortcuts sheet: a modal over everything, two columns on a wide screen, one on a phone. */
.ashk{position:fixed;inset:0;z-index:2000000;display:flex;align-items:flex-start;justify-content:center;padding:12vh 16px 16px;background:color-mix(in srgb, var(--si-rail) 45%, transparent);font-family:var(--si-body);animation:ashp-fade .14s ease-out}
.ashk__card{display:flex;flex-direction:column;width:min(720px,100%);max-height:min(620px,80vh);background:var(--si-ground);color:var(--si-ink);border:1px solid var(--si-rule);border-radius:var(--si-r-md);box-shadow:0 24px 60px color-mix(in srgb, var(--si-rail) 35%, transparent);overflow:hidden;animation:ashp-rise .16s ease-out}
.ashk__head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 16px 14px 22px;border-bottom:1px solid var(--si-rule)}
.ashk__title{margin:0;font-family:var(--si-display);font-size:22px;font-weight:400;line-height:1.15}
.ashk__close{flex:none;font:inherit;font-size:13px;min-height:36px;padding:0 14px;border-radius:8px;border:1px solid var(--si-rule);background:var(--si-soft);color:var(--si-ink);cursor:pointer}
.ashk__close:hover{background:var(--si-rule)}
.ashk__close:focus-visible{outline:2px solid var(--si-ring);outline-offset:2px}
.ashk__cols{flex:1 1 auto;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 28px;padding:8px 22px 16px;align-content:start}
.ashk__gtitle{margin:0;padding:14px 0 6px;font-size:11.5px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:var(--si-accent)}
.ashk__list{list-style:none;margin:0;padding:0}
.ashk__row{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:46px;border-bottom:1px solid var(--si-rule)}
.ashk__row:last-child{border-bottom:0}
.ashk__what{display:grid;min-width:0}
.ashk__label{font-size:15.5px}
.ashk__hint{font-size:12.5px;color:var(--si-muted)}
.ashk__keys{flex:none;display:inline-flex;gap:4px}
.ashk kbd{font:inherit;font-size:12.5px;min-width:26px;text-align:center;padding:3px 8px;border-radius:6px;border:1px solid var(--si-rule);border-bottom-width:2px;background:var(--si-soft);color:var(--si-ink)}
.ashk__foot{padding:9px 22px;border-top:1px solid var(--si-rule);font-size:12.5px;color:var(--si-muted)}
.ashk__foot kbd{font-size:11.5px;min-width:0;padding:1px 6px;border-bottom-width:1px}
@media (max-width:899px){
  .ash-shortcuts{display:none}
  .ashk{padding:0}
  .ashk__card{width:100%;height:100%;max-height:none;border:0;border-radius:0;box-shadow:none}
  .ashk__cols{grid-template-columns:minmax(0,1fr)}
  .ashk__foot{display:none}
}
@media (prefers-reduced-motion:reduce){.ashk,.ashk__card{animation:none}}
[data-collapsed] .ash-rail{width:76px}
[data-collapsed] .ash-brand{justify-content:center;padding:18px 0 16px}
[data-collapsed] .ash-brand__words{display:none}
[data-collapsed] .ash-rail__scroll{padding:12px 10px;overflow-x:hidden}
[data-collapsed] .ash-rail__foot{padding:10px 10px 14px}
[data-collapsed] .ash-group__title{height:1px;padding:0;margin:8px 10px 6px;overflow:hidden;font-size:0;background:var(--ash-rule)}
[data-collapsed] .ash-item{position:relative;justify-content:center;gap:0;padding:0}
[data-collapsed] .ash-item__label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
[data-collapsed] .ash-item__time,[data-collapsed] .ash-item__trail,[data-collapsed] .ash-subs,[data-collapsed] .ash-group--recent,[data-collapsed] .ash-slot{display:none}
[data-collapsed] .ash-badge{position:absolute;top:3px;right:5px;min-width:17px;height:17px;padding:0 4px;font-size:10.5px}
[data-collapsed] .ash-collapse{justify-content:center;padding:0;gap:0}
[data-collapsed] .ash-collapse__label,[data-collapsed] .ash-collapse__keys{display:none}
@media (prefers-reduced-motion:reduce){.ash-rail{transition:none}}

/* The phone drawer: the rail's own colors, so phone and desktop match. */
.ash-nav--drawer{
  --ash-ink:var(--si-rail-ink);
  --ash-muted:color-mix(in srgb, var(--si-rail-ink) 70%, transparent);
  --ash-label:var(--si-rail-mark);
  --ash-title:color-mix(in srgb, var(--si-rail-ink) 52%, transparent);
  --ash-selected:color-mix(in srgb, var(--si-rail-ink) 11%, transparent);
  --ash-hover:color-mix(in srgb, var(--si-rail-ink) 8%, transparent);
  --ash-current:var(--si-accent);
  --ash-rule:color-mix(in srgb, var(--si-rail-ink) 12%, transparent);
  padding:8px 4px 16px;
}
/* The drawer opens from the light phone bar, so Sanity draws its header (your name, close),
   Tasks and Sign out in the light scheme. Repaint them in the rail's colours. */
[data-ui="Layer"] > [data-ui="Card"]:has(.ash-nav--drawer),
[data-ui="Layer"] > [data-ui="Card"]:has(.ash-nav--drawer) [data-ui="Card"],
[data-ui="Layer"] > [data-ui="Card"]:has(.ash-nav--drawer) [data-ui="Button"]{
  --card-fg-color:var(--si-rail-ink)!important;
  --card-muted-fg-color:color-mix(in srgb, var(--si-rail-ink) 72%, transparent)!important;
  --card-icon-color:var(--si-rail-ink)!important;
  --card-border-color:color-mix(in srgb, var(--si-rail-ink) 12%, transparent);
  color:var(--si-rail-ink)!important;
}
[data-ui="Layer"] > [data-ui="Card"]:has(.ash-nav--drawer),
[data-ui="Layer"] > [data-ui="Card"]:has(.ash-nav--drawer) [data-ui="Card"]{
  --card-bg-color:var(--si-rail);
  background-color:var(--si-rail)!important;
}
[data-ui="Layer"] > [data-ui="Card"]:has(.ash-nav--drawer) [data-ui="Button"]{--card-bg-color:transparent!important;background-color:transparent!important;box-shadow:none!important}
[data-ui="Layer"] > [data-ui="Card"]:has(.ash-nav--drawer) [data-ui="Button"]:hover{background-color:color-mix(in srgb, var(--si-rail-ink) 8%, transparent)!important}
/* Your name is its own light-scheme text. The Drafts pill keeps Sanity's colors. */
[data-ui="Layer"] > [data-ui="Card"]:has(.ash-nav--drawer) [data-ui="Text"]:not([data-ui="ReleasesNav"] *){color:var(--si-rail-ink)!important}

/* ---------- The top bar (wide) ---------- */
.si-shell__bar{display:flex;align-items:stretch;min-width:0;max-width:100%;overflow-x:clip;background:var(--si-ground);border-bottom:1px solid var(--si-rule)}
.ash-bar__lead{flex:0 1 auto;display:flex;align-items:center;gap:20px;padding:0 8px 0 24px;min-width:0;font-family:var(--si-body)}
/* A fixed width, so the search box stays put from screen to screen. */
.ash-bar__where{position:relative;display:grid;align-content:center;gap:1px;flex:0 1 220px;width:220px;min-width:0;min-height:40px}
.ash-bar__where > *{transition:opacity .18s ease,transform .18s ease}
.ash-bar__where[data-heading] > .ash-bar__title{opacity:0;transform:translateY(5px)}
.ash-bar__where[data-heading] > :last-child{transform:translateY(-11px)}
@media (prefers-reduced-motion:reduce){.ash-bar__where > *{transition:none}}
.ash-bar__title{display:block;max-width:min(40vw,520px);font-family:var(--si-display);font-size:20px;line-height:1.15;color:var(--si-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ash-bar__sep{margin:0 8px;color:var(--si-rule)}
.ash-bar__doc{color:var(--si-muted)}
.ash-bar__date{font-size:12.5px;color:var(--si-muted);white-space:nowrap}
.ash-search{display:flex;align-items:center;gap:10px;width:clamp(220px,26vw,380px);height:38px;padding:0 10px 0 12px;border:1px solid var(--si-rule);border-radius:var(--si-r-sm);background:var(--si-card);color:var(--si-muted);font:inherit;font-size:14.5px;cursor:pointer;text-align:left}
.ash-search:hover{border-color:var(--si-muted)}
.ash-search:focus-visible{outline:2px solid var(--si-ring);outline-offset:2px}
.ash-search__icon{display:grid;font-size:20px}
.ash-search__text{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ash-search__keys{flex:none;font:inherit;font-size:12px;padding:2px 7px;border-radius:6px;background:var(--si-soft);color:var(--si-muted);border:1px solid var(--si-rule)}
/* Narrow windows (E13): the lead and its 220px search box have no room below the wide rule, so they never draw there, and above it they may shrink instead of pushing the bar past the screen. */
.ash-search{max-width:100%;flex:0 1 auto}
@media (max-width:899px){.ash-bar__lead{display:none!important}}
/* Sanity's own controls (Drafts, people, help) do not report their width, so the search box used to slide under them on a small laptop. */
.ash-bar__sanity{flex:1 1 auto;min-width:184px}
@media (max-width:1199px){.ash-search__keys{display:none}}
@media (max-width:999px){.ash-search{flex:none;width:40px;padding:0;justify-content:center}.ash-search__text{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}}
/* Inside Content, the line under the title is the way back: Content / Pages. */
.ash-crumbs{display:flex;align-items:center;gap:6px;min-width:0;font-size:12.5px;white-space:nowrap}
.ash-crumbs a{color:var(--si-muted);text-decoration:none;overflow:hidden;text-overflow:ellipsis}
.ash-crumbs a:hover{color:var(--si-accent);text-decoration:underline;text-underline-offset:3px}
.ash-crumbs a:focus-visible{outline:2px solid var(--si-ring);outline-offset:2px;border-radius:3px}
.ash-crumbs__sep{color:var(--si-rule)}
/* The right end: a solid "New" with its menu, then the account avatar (BarMenus.tsx). */
.ash-bar__end{flex:none;display:flex;align-items:center;gap:10px;padding:0 16px 0 6px}
.ash-new{display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 12px 0 10px;border:0;border-radius:var(--si-r-sm);background:var(--si-accent);color:var(--si-on-accent);font-family:var(--si-body);font-size:14.5px;font-weight:650;cursor:pointer}
.ash-new:hover{background:var(--si-accent-dark)}
.ash-new:focus-visible{outline:2px solid var(--si-ring);outline-offset:2px}
.ash-new svg{width:20px;height:20px}
.ash-new .ash-new__chev{width:16px;height:16px;opacity:.85}
.ash-new--round{width:36px;height:36px;padding:0;justify-content:center;border-radius:50%}
.ash-avatar{flex:none;width:36px;height:36px;padding:0;border-radius:50%;border:2px solid var(--si-rule);background:var(--si-soft);color:var(--si-accent);font-family:var(--si-body);font-size:13px;font-weight:700;display:grid;place-items:center;overflow:hidden;cursor:pointer}
.ash-avatar:hover{border-color:var(--si-accent)}
.ash-avatar:focus-visible{outline:2px solid var(--si-ring);outline-offset:2px}
.ash-avatar img{width:100%;height:100%;object-fit:cover;display:block}
.ash-who{display:grid;gap:2px;padding:8px 12px 10px;font-family:var(--si-body)}
.ash-who__name{font-size:15px;font-weight:650;color:var(--si-ink)}
.ash-who__role{font-size:12.5px;color:var(--si-muted)}
.si-shell__bar--phone .ash-bar__end{padding:0 10px 0 2px;gap:8px}
/* Very narrow phones: + and the avatar need the room, so Sanity's mark (the drawer shows it)
   and its Tasks icon step aside rather than overlapping Drafts. */
@media (max-width:400px){
  .si-shell__bar--phone [data-testid="studio-navbar"] a:has(img[src$="favicon.svg"]){display:none!important}
  .si-shell__bar--phone [data-testid="tasks-toolbar"]{display:none!important}
  .si-shell__bar--phone .ash-bar__end{gap:6px;padding-right:8px}
}
/* Sanity's own + and avatar menu are replaced by New and the account menu above. */
.si-shell__bar [data-testid="new-document-button"],
.si-shell__bar #user-menu{display:none!important}
.ash-bar__sanity [data-ui="Navbar"], .ash-bar__sanity > [data-ui="Card"]{border-bottom:0!important;background:transparent!important}

/* Sanity's own logo, workspace button and search icon repeat the rail's lockup and the
   labelled search box, so on a wide screen they step aside (the search box opens the same
   search). Drafts, Tasks, presence and help stay; + and the avatar are ours (below). */
.si-shell__bar:not(.si-shell__bar--phone) .ash-bar__sanity [data-testid="studio-navbar"] > [data-ui="Grid"] > [data-ui="Flex"]:first-child > :first-child{display:none!important}
.si-shell__bar:not(.si-shell__bar--phone) .ash-bar__sanity span:has(> [data-testid="studio-search"]){position:absolute!important;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
/* Phones: the workspace button only repeats the site's name, cut short; the mark stays. */
.si-shell__bar--phone [data-testid="studio-navbar"] > [data-ui="Grid"] > [data-ui="Flex"]:first-child [data-ui="MenuButton"]{display:none!important}
/* Sanity's product announcements card ("What's new in Sanity") is not for a site's editors. */
[data-si-shell] ~ * [data-ui="whats-new-root"], body [data-ui="whats-new-root"],
/* ...and the empty 320px popover box it sits in, which a narrow phone can push past the edge. Only the Popover itself: Sanity draws every popover, menu and dialog in ONE shared [data-portal], so hiding the portal (the first try) hid the New menu, the account menu and the welcome dialog too. */
body [data-ui="Popover"]:has([data-ui="whats-new-root"]){display:none!important}
/* Sanity's paid-plan upsell: there is no setting for it. Wide screens: the unlabelled bolt
   button in Sanity's own bar (the only bolt there; our Quick update bolt lives outside that bar).
   Phones: the "Upgrade from free" row of the menu drawer, the row just before the "Manage who can edit"
   link. Plus the trial dialog it opens. */
[data-testid="studio-navbar"] button[data-ui="Button"]:has([data-sanity-icon="bolt"]),
li:has(button):has(+ li a[href*="/manage/project/"]):not(:has(a)),
#free-trial-modal{display:none!important}
/* The Drafts / Published menu opened zero pixels tall (Sanity sized it to the room it measured in
   the bar, which came out as none), so it seemed not to open at all. Give it its height back. */
[data-ui="MenuButton__popover"]:has([data-testid^="release-"]){max-height:min(70vh,480px)!important}
[data-ui="ReleasesNav"]{cursor:pointer}

/* The document actions menu (the "..." in the editor footer) opens upward: on a short screen it scrolls inside itself instead of running off the top of the window (E11). */
body [data-ui="Popover"] [data-ui="Menu"]:has([data-testid^="action-"]){max-height:max(220px,calc(100vh - 210px));overflow-y:auto;overscroll-behavior:contain}

[data-si-shell] [data-tour="navbar-status"]{
  --card-bg-color:var(--si-ground);
  --card-fg-color:var(--si-ink);
  --card-muted-fg-color:var(--si-muted);
  --card-border-color:var(--si-rule);
  background-color:var(--si-ground)!important;
  color:var(--si-ink);
  border-color:var(--si-rule)!important;
  padding-top:6px!important;padding-bottom:6px!important;
}
[data-si-shell] [data-tour="navbar-status"] [data-ui="Text"]{font-size:14px!important}
[data-si-shell] [data-tour="navbar-status"] a{color:inherit!important;text-decoration:underline;text-underline-offset:3px}

/* Content lists (the desk). Roomier rows and a clear title on every column, the way the
   list screens in Stripe, Kajabi and Linear read: one line per item, 44px to hit, the
   column's name set in the display face. Sanity draws the panes; this only sizes them. */
${W} [data-testid="pane-header"] [data-ui="Text"]:not(button [data-ui="Text"]){font-family:var(--si-display);font-size:18px!important;line-height:1.2}
${W} [data-testid="structure-tool-list-pane"] a[data-ui="PreviewCard"],
${W} [data-testid="document-list-pane"] a[data-ui="PreviewCard"]{min-height:44px;display:flex;align-items:center;border-radius:8px}
${W} [data-testid="structure-tool-list-pane"] a[data-ui="PreviewCard"] > *,
${W} [data-testid="document-list-pane"] a[data-ui="PreviewCard"] > *{flex:1 1 auto;min-width:0}
${W} [data-testid="structure-tool-list-pane"] a[data-ui="PreviewCard"] [data-ui="Text"]{font-size:15px!important}

/* The document editor: field names a touch firmer, in the page's ink, so a long form
   scans by its labels. Sanity's sizes are kept (16px already). */
[data-si-shell] [data-ui="fieldHeaderContentBox"] label[data-ui="Text"]{font-weight:600;color:var(--si-ink)}

/* The editor's form column and its side cards sit on white panels with a hairline, so the
   form reads as a sheet on the page instead of melting into it. Sanity's
   own default-tone cards inside a panel take the white too, so the tabs, inputs and the
   portable-text toolbar match the sheet; tinted cards (warnings, errors) keep their tone. */
.aed-panel{background:var(--si-card);border:1px solid var(--si-rule);border-radius:var(--si-r-md);min-width:0}
.aed-panel--main{padding:8px 24px 24px}
.aed-panel, .aed-panel [data-ui="Card"][data-tone="default"]{--card-bg-color:var(--si-card)!important}
.aed-panel [data-ui="Card"][data-tone="default"]{background-color:var(--si-card)}
@media (max-width:700px){.aed-panel--main{padding:4px 14px 18px}}

/* ---------- The command palette (CommandPalette.tsx), drawn in document.body ---------- */
.ashp{position:fixed;inset:0;z-index:2000000;display:flex;align-items:flex-start;justify-content:center;padding:12vh 16px 16px;background:color-mix(in srgb, var(--si-rail) 45%, transparent);font-family:var(--si-body);animation:ashp-fade .14s ease-out}
.ashp__card{display:flex;flex-direction:column;width:min(900px,100%);max-height:min(560px,76vh);background:var(--si-ground);color:var(--si-ink);border:1px solid var(--si-rule);border-radius:var(--si-r-md);box-shadow:0 24px 60px color-mix(in srgb, var(--si-rail) 35%, transparent);overflow:hidden;animation:ashp-rise .16s ease-out}
.ashp__field{display:flex;align-items:center;gap:10px;padding:0 12px 0 16px;border-bottom:1px solid var(--si-rule)}
.ashp__searchicon{display:grid;font-size:22px;color:var(--si-muted)}
.ashp__input{flex:1 1 auto;min-width:0;height:56px;border:0;background:transparent;font:inherit;font-size:17px;color:inherit;outline:none}
.ashp__input::placeholder{color:var(--si-muted)}
.ashp__field:focus-within{box-shadow:inset 0 -2px 0 var(--si-accent)}
.ashp__close{flex:none;font:inherit;font-size:12px;padding:3px 8px;border-radius:6px;border:1px solid var(--si-rule);background:var(--si-soft);color:var(--si-muted);cursor:pointer}
.ashp__close:focus-visible{outline:2px solid var(--si-ring);outline-offset:2px}
.ashp__list{flex:1 1 auto;min-height:0;overflow-y:auto;padding:6px 8px 8px;scrollbar-width:thin}
.ashp__main{flex:1 1 auto;min-height:0;display:flex}
.ashp__preview{display:none}
@media (min-width:860px){
  .ashp__preview{display:grid;align-content:start;gap:10px;flex:none;width:320px;padding:16px;border-left:1px solid var(--si-rule);background:var(--si-card);overflow:hidden}
  .ashp__preview .pgp{width:100%}
}
.ashp__bigicon{display:grid;place-items:center;aspect-ratio:16/10;border-radius:var(--si-r-sm);background:var(--si-ground);color:var(--si-accent);font-size:56px}
.ashp__pname{margin:0;font:400 20px/1.2 var(--si-display);overflow-wrap:anywhere}
.ashp__pabout{margin:0;font-size:14px;line-height:1.45;color:var(--si-muted);overflow-wrap:anywhere}
.ashp__pgo{display:flex;gap:8px;margin-top:2px}
.ashp__pgo button{min-height:36px;padding:0 14px;border-radius:var(--si-r-sm);border:1px solid var(--si-rule);background:var(--si-card);color:inherit;font:600 14px/1 var(--si-body);cursor:pointer}
.ashp__pgo button:first-child{background:var(--si-accent);border-color:var(--si-accent);color:var(--si-on-accent)}
.ashp__title{padding:12px 10px 6px;font-size:11.5px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:var(--si-accent)}
.ashp__row{display:flex;align-items:center;gap:12px;min-height:44px;padding:0 10px;border-radius:var(--si-r-sm);cursor:pointer;font-size:15.5px}
.ashp__row[data-active]{background:var(--si-accent);color:var(--si-on-accent)}
.ashp__icon{display:grid;flex:none;font-size:22px;color:var(--si-muted)}
.ashp__row[data-active] .ashp__icon,.ashp__row[data-active] .ashp__hint{color:inherit}
.ashp__label{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ashp__hint{flex:none;max-width:45%;font-size:13px;color:var(--si-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ashp__empty{padding:22px 12px;text-align:center;font-size:15px;color:var(--si-muted)}
.ashp__empty--quiet{padding:10px 12px;font-size:13px}
.ashp__foot{display:flex;gap:16px;padding:9px 16px;border-top:1px solid var(--si-rule);font-size:12.5px;color:var(--si-muted)}
.ashp__foot kbd{font:inherit;font-size:11.5px;padding:1px 6px;border-radius:5px;border:1px solid var(--si-rule);background:var(--si-soft)}
@keyframes ashp-fade{from{opacity:0}to{opacity:1}}
@keyframes ashp-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@media (max-width:899px){
  .ashp{padding:0}
  .ashp__card{width:100%;height:100%;max-height:none;border:0;border-radius:0;box-shadow:none}
  .ashp__foot{display:none}
  .ashp__input{font-size:16px}
}
@media (prefers-reduced-motion:reduce){.ashp,.ashp__card{animation:none}}
/* ---- Phones (2026-12-13 phone pass): thumb-sized controls --------------------------------------
   Sanity draws its buttons 27px square, too small for a thumb. Below the wide rule they are 40px
   at least, the bar drops the presence button (nobody else is editing on a phone), and menus
   and the tour's buttons get 44px rows. */
@media (max-width:899px){
  [data-si-shell]:not([data-wide]) :is([data-ui="Button"],[data-ui="StatusButton"],[data-ui="MenuButton"]){min-width:40px;min-height:40px}
  [data-portal] :is([data-ui="Button"],[data-ui="StatusButton"],[data-ui="MenuButton"]){min-width:40px;min-height:40px}
  [data-si-shell]:not([data-wide]) .ui-howto{min-height:40px}
  body .ui-action{min-height:44px!important}
  .ashp__close{min-height:44px;min-width:44px}
  .ashp__title{font-size:12.5px}
  .si-shell__bar--phone #global-presence-menu{display:none!important}
  /* The section editor fills a phone screen, but in Live preview it is drawn inside the panel's own
     layer (z 1), under the bar's Sanity layer (z 100): the menu button, logo, Drafts and search sat
     on top of its header and close button. While it is open the bar's layer stops stacking. */
  body:has([data-section-editor]) .ash-bar__sanity > [data-ui="Layer"]{z-index:auto!important}
  .ash-new--round,.ash-avatar{width:40px;height:40px}
  .si-shell__bar--phone .ash-bar__end{gap:4px;padding-right:6px}
  body [data-ui="MenuItem"]{min-height:44px}
  body .ncs-tour-pop__foot button{min-height:44px!important;min-width:44px!important}
  .ash-group__title{font-size:12.5px}
  .ash-item{min-height:46px}
  .ash-group--recent .ash-item{min-height:44px}
  /* The Published / Draft chips sat in a 107px strip beside eight header icons, so "Published" was cut off at the left. They take the whole first line; the icons wrap under them. */
  [data-ui="Flex"]:has(> [data-ui="Card"] > [data-testid="document-perspective-list"]){flex-wrap:wrap;row-gap:2px}
  [data-ui="Card"]:has(> [data-testid="document-perspective-list"]){flex:1 1 100%;max-width:100%}
}
`;
