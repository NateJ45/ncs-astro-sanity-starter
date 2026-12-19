// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// How the Site Guide looks (PORTS.md card 242)
// =============================================================================
// Every colour and typeface is one of the kit's variables (KitScope), so each Studio keeps its
// own. Widths are the ROOT's, not the window's: the side menu can be open or shut.
//   .wk-root   the tool: fills its space and is the container the queries measure
//   .wk-main   the one thing that scrolls
// =============================================================================

export const WIKI_CSS = `
.wk-root{container:wiki / inline-size;height:100%;min-height:0;display:flex;flex-direction:column;background:var(--ui-paper)}
.ui-wk{font-size:17px;line-height:1.6}
.ui-wk .ui-wk{font-size:inherit}
.ui-wk :where(h1,h2,summary,li,p,td,th,a,strong){overflow-wrap:break-word;min-width:0}
.ui-wk :where(button){font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:left}
.ui-wk :where(h1,h2)[tabindex="-1"]:focus{outline:none}
.ui-wk :where(h1,h2)[tabindex="-1"]:focus-visible{outline:3px solid var(--ui-focus);outline-offset:4px;border-radius:4px}
.ui-wk .wk-link{color:var(--ui-heading);font-size:15px;font-weight:600;text-decoration:underline;text-underline-offset:3px;min-height:32px}
.ui-wk .wk-link:hover{text-decoration-thickness:2px}
.ui-wk .ui-chip[class]{display:inline;background:var(--ui-surface);color:var(--ui-ink);border:1px solid var(--chip-border);box-shadow:none;font:600 .94em/1.5 var(--ui-body);padding:.08em .4em;border-radius:5px;vertical-align:baseline;white-space:normal;-webkit-box-decoration-break:clone;box-decoration-break:clone}

/* The frame */
.wk-bar{display:flex;align-items:center;gap:4px;flex:none;min-height:52px;padding:0 8px;border-bottom:1px solid var(--ui-rule);background:var(--ui-surface);font-size:15px;font-weight:600;position:sticky;top:0;z-index:2}
.ui-wk .wk-bar :is(a,button):not([data-ui]){display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 10px;border-radius:8px;color:var(--ui-ink);text-decoration:none;white-space:nowrap}
.ui-wk .wk-bar :is(a,button):not([data-ui]):hover{background:var(--ui-paper)}
.wk-bar a{margin-right:auto}
.wk-bar svg,.wk-left__head svg,.wk-find svg{font-size:22px;flex:none}
.ui-wk .wk-bar button.wk-bar__icon:not([data-ui]){justify-content:center;width:44px;padding:0}
.wk-frame{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr)}
.wk-main{flex:1;min-height:0;min-width:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--ui-rule) transparent}
.wk-left,.wk-right,.wk-tools{display:none}
.wk-page{min-width:0;width:100%;max-width:44rem;margin:0 auto;padding:24px 16px 64px}
@container wiki (min-width:52rem){
  .wk-bar{display:none}
  .wk-frame[data-tree]{grid-template-columns:17rem minmax(0,1fr)}
  .wk-left{display:block;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:20px 12px 40px 16px;border-right:1px solid var(--ui-rule);scrollbar-width:thin;scrollbar-color:var(--ui-rule) transparent}
  .wk-tools{display:flex;justify-content:flex-end;gap:20px;margin-bottom:4px}
  .wk-page{max-width:48rem;padding:24px 32px 96px}
  .wk-page .ui-wk,.wk-page.ui-wk{font-size:18px}
}
@container wiki (min-width:72rem){
  .wk-cols{display:grid;grid-template-columns:minmax(0,48rem) 14rem;justify-content:center}
  .wk-right{display:block;position:sticky;top:0;align-self:start;max-height:100vh;overflow-y:auto;padding:72px 20px 24px 0}
  .wk-left .wk-toc{display:none}
}
/* With the contents hidden there is room for "On this page" sooner. */
@container wiki (min-width:62rem){
  .wk-frame:not([data-tree]) .wk-cols{display:grid;grid-template-columns:minmax(0,48rem) 14rem;justify-content:center}
  .wk-frame:not([data-tree]) .wk-right{display:block;position:sticky;top:0;align-self:start;max-height:100vh;overflow-y:auto;padding:72px 20px 24px 0}
}

/* The contents */
.wk-left__head{display:flex;align-items:center;justify-content:space-between;padding:0 8px 8px 4px}
.ui-wk .wk-left__head a:not([data-ui]){display:inline-flex;align-items:center;gap:6px;min-height:32px;font-size:15px;font-weight:650;color:var(--ui-ink);text-decoration:none}
.ui-wk .wk-left__head a:not([data-ui]):hover{text-decoration:underline;text-underline-offset:3px}
.ui-wk .wk-find{display:flex;align-items:center;gap:8px;width:100%;min-height:40px;padding:0 8px;margin:0 0 16px;border:1px solid var(--ui-rule);border-radius:8px;background:var(--ui-surface);color:var(--ui-muted);font-size:15px}
.ui-wk .wk-find:hover{border-color:var(--ui-muted)}
.wk-find span{flex:1}
.wk-find kbd{font:600 12px/1 var(--ui-body);border:1px solid var(--ui-rule);border-radius:4px;padding:4px 7px}
.wk-tree ul{list-style:none;padding:0}
.wk-tree>ul{display:grid;gap:4px}
.ui-wk .wk-tree button{display:flex;align-items:center;gap:4px;width:100%;min-height:40px;padding:6px 8px 6px 0;border-radius:8px;font-size:15.5px;font-weight:650;line-height:1.3;color:var(--ui-ink)}
.ui-wk .wk-tree button:hover{background:color-mix(in srgb,var(--ui-ink) 6%,transparent)}
.wk-tree button svg,.wk-fold>summary>svg{flex:none;font-size:22px;color:var(--ui-muted);transition:transform .15s ease}
.wk-tree button[aria-expanded="true"] svg,.wk-fold[open]>summary>svg{transform:rotate(90deg)}
.wk-tree ul ul{margin:0 0 8px 11px;padding-left:8px;border-left:1px solid var(--ui-rule)}
.ui-wk .wk-tree li li>a:not([data-ui]){display:flex;align-items:center;min-height:36px;padding:6px 8px 6px 12px;border-radius:8px;font-size:15px;line-height:1.35;color:var(--ui-ink);text-decoration:none}
.wk-tree li li>a>span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.ui-wk .wk-tree li li>a:not([data-ui]):hover{background:color-mix(in srgb,var(--ui-ink) 6%,transparent)}
.ui-wk .wk-tree li li>a[aria-current="page"]:not([data-ui]){background:color-mix(in srgb,var(--ui-heading) 12%,transparent);box-shadow:inset 3px 0 0 var(--ui-heading);color:var(--ui-heading);font-weight:650}
.wk-side__title{font:650 14px/1.4 var(--ui-body);color:var(--ui-ink);padding:0 0 8px 13px}
.wk-toc{list-style:none;padding:0}
.ui-wk .wk-tree ul.wk-toc{margin:6px 0 10px 12px;padding:0;border:0}
.ui-wk .wk-tree .wk-toc li>a:not([data-ui]){border-radius:0}
.ui-wk .wk-toc li>a:not([data-ui]){display:block;min-height:0;padding:5px 8px 5px 12px;border-left:2px solid var(--ui-rule);border-radius:0;font-size:14px;line-height:1.4;color:var(--ui-muted);text-decoration:none}
.ui-wk .wk-toc li>a:not([data-ui]):hover{color:var(--ui-ink)}
.ui-wk .wk-toc li>a[aria-current]:not([data-ui]){border-left-color:var(--ui-heading);color:var(--ui-ink);font-weight:650}

/* The page */
.wk-article{container:wkpage / inline-size}
.wk-article>*+*{margin-top:28px}
.wk-top{display:grid;justify-items:start;gap:8px;padding-bottom:20px;border-bottom:1px solid var(--ui-rule)}
.wk-top h1{font-family:var(--ui-display);font-weight:var(--ui-display-weight);font-size:clamp(28px,2.2vw + 16px,38px);line-height:1.15;color:var(--ui-ink);text-wrap:balance;margin-top:4px}
.wk-top__lead{font-size:19px;line-height:1.5;color:var(--ui-muted);text-wrap:pretty}
.wk-top .wk-top__meta{list-style:none;padding:0;margin-left:-20px;clip-path:inset(0 0 0 20px);display:flex;flex-wrap:wrap;font-size:14px;color:var(--ui-muted)}
.wk-top__meta li{position:relative;padding-left:20px}
/* The dot sits in the space before each one, and the list hides that space at the start of a line. */
.wk-top__meta li::before{content:'';position:absolute;left:8px;top:calc(50% - 2px);width:4px;height:4px;border-radius:50%;background:currentColor}
.wk-body{display:grid;gap:16px}
.wk-body>*{min-width:0}
.wk-h{display:flex;align-items:center;gap:8px;margin-top:20px}
.wk-h:first-child{margin-top:0}
.wk-h h2{scroll-margin-top:20px;font-family:var(--ui-display);font-weight:var(--ui-display-weight);font-size:clamp(22px,.9vw + 16px,26px);line-height:1.25;color:var(--ui-ink);text-wrap:balance}
.ui-wk .wk-h__link{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:6px;font-size:21px;color:var(--ui-muted)}
.ui-wk .wk-h__link:hover{background:color-mix(in srgb,var(--ui-ink) 8%,transparent);color:var(--ui-ink)}
@media (hover:hover){.wk-h__link{opacity:0}.wk-h:hover .wk-h__link,.wk-h__link:focus-visible{opacity:1}}
.wk-h__said{font-size:14px;color:var(--ui-muted)}
.wk-bullets{padding-left:1.35em;display:grid;gap:6px}
.wk-bullets li::marker{color:var(--ui-muted)}
.wk-body>.wk-where:first-child{border-top:0;padding-top:0}
.wk-steps{list-style:none;padding:0;display:grid;gap:14px}
.wk-steps>li{display:grid;grid-template-columns:38px minmax(0,1fr);gap:10px}
.wk-steps__n{display:grid;justify-items:center;align-content:start}
.wk-steps__n .ui-stone{font-size:15px}
.wk-steps>li>div{padding-top:1px;min-width:0}
.wk-steps__see{margin-top:4px;font-size:.94em;color:var(--ui-muted)}
.wk-steps__see b{font-weight:650}
.wk-facts{display:flex;flex-wrap:wrap;gap:4px 28px;font-size:16px;margin-top:4px}
.wk-facts>div{display:flex;gap:8px}
.wk-facts dt{color:var(--ui-muted)}
.wk-facts dd{margin:0;font-weight:650}
.wk-ready{width:100%;margin-top:12px}
.wk-ready h2{font:650 17px/1.4 var(--ui-body);color:var(--ui-ink);margin-bottom:2px}
.wk-ready .wk-checks__foot{margin-top:0}
.wk-copy{border:1px solid var(--ui-rule);border-radius:8px;background:var(--ui-surface)}
.wk-copy>p{padding:12px 16px 16px;white-space:pre-wrap;overflow-wrap:anywhere}
.wk-copy__head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 16px;padding:8px 16px;border-bottom:1px solid var(--ui-rule);font-size:15px;font-weight:650}
.wk-copy__do{display:flex;align-items:center;gap:12px;margin-left:auto}
.wk-copy__do [role=status]{font-weight:400;color:var(--ui-muted)}
.wk-where__new{font-weight:400;color:var(--ui-muted)}
.wk-tree__group>p{margin:8px 0 0 11px;padding:6px 8px 2px 21px;font-size:13.5px;font-weight:650;line-height:1.3;color:var(--ui-muted)}
.wk-home h3{font:650 15px/1.4 var(--ui-body);color:var(--ui-muted);margin:14px 0 2px}
.wk-checks ul{list-style:none;padding:0;display:grid;gap:2px}
.wk-checks label{display:grid;grid-template-columns:24px minmax(0,1fr);gap:12px;padding:8px;margin:0 -8px;border-radius:8px;cursor:pointer}
.wk-checks label:hover{background:color-mix(in srgb,var(--ui-ink) 5%,transparent)}
/* Drawn here in full: the Studio's reset takes the browser's own box away. */
.ui-wk .wk-checks input[type=checkbox]{appearance:none;-webkit-appearance:none;display:grid;place-content:center;width:22px;height:22px;margin:2px 0 0;border:1.5px solid var(--ui-muted);border-radius:5px;background:var(--ui-surface);cursor:pointer}
.ui-wk .wk-checks input[type=checkbox]:checked{background:var(--ui-heading);border-color:var(--ui-heading)}
.ui-wk .wk-checks input[type=checkbox]:checked::before{content:'';width:6px;height:11px;margin-top:-3px;border:solid var(--ui-paper);border-width:0 2.5px 2.5px 0;transform:rotate(45deg)}
.ui-wk .wk-checks input[type=checkbox]:focus-visible{outline:3px solid var(--ui-focus);outline-offset:2px}
.wk-checks input:checked+span{color:var(--ui-muted)}
.wk-checks__foot{display:flex;align-items:center;flex-wrap:wrap;gap:4px 16px;min-height:32px;margin-top:4px;font-size:14px;color:var(--ui-muted)}
.wk-where{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;font-size:15.5px;padding:10px 0;border-block:1px solid var(--ui-rule)}
.wk-where__word{color:var(--ui-muted)}
.wk-where ol{list-style:none;padding:0;display:flex;flex-wrap:wrap;font-weight:650}
.wk-where li+li::before{content:'\\203A';margin:0 8px;color:var(--ui-muted);font-weight:400}
.wk-where a{margin-left:auto;font-weight:650}
.wk-callout{display:grid;gap:4px;padding:14px 18px 16px;border-left:4px solid;border-radius:6px}
.wk-callout__head{display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px;line-height:1.4}
.wk-callout__head svg{font-size:23px;margin-left:-3px;color:var(--wk-tone)}
.wk-callout__word{font-weight:650;color:var(--wk-tone)}
.wk-fold{border:1px solid var(--ui-rule);border-radius:8px;background:var(--ui-surface);scroll-margin-top:20px}
.wk-fold+.wk-fold{margin-top:-8px}
.wk-fold>summary{display:flex;align-items:center;gap:8px;min-height:48px;padding:10px 14px 10px 10px;font-weight:650;line-height:1.4;cursor:pointer;list-style:none;border-radius:8px}
.wk-fold>summary::-webkit-details-marker{display:none}
.wk-fold>summary:hover{background:color-mix(in srgb,var(--ui-ink) 5%,transparent)}
.ui-wk .wk-fold>summary:focus-visible{outline:3px solid var(--ui-focus);outline-offset:2px}
.wk-fold__body{display:grid;gap:14px;padding:4px 16px 18px 40px}
.wk-table{width:100%;border-collapse:collapse;font-size:16px;line-height:1.5}
.wk-table :is(th,td){text-align:left;vertical-align:top;padding:10px 16px 10px 0;border-bottom:1px solid var(--ui-rule)}
.wk-table th{font-weight:650;font-size:14px;color:var(--ui-muted)}
.wk-table__label{display:none}
.wk-quote{padding-left:18px;border-left:3px solid var(--ui-marker)}
.wk-quote footer{font-size:15px;color:var(--ui-muted);margin-top:4px}
.ui-wk .ui-shot__frame{box-shadow:none}
.wk-foot{display:grid;gap:20px;padding-top:24px;border-top:1px solid var(--ui-rule)}
.wk-foot h2,.wk-home h2{font:650 17px/1.4 var(--ui-body);color:var(--ui-ink);margin-bottom:4px}
.wk-ask{font-size:16px;color:var(--ui-muted)}
.wk-turn{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.ui-wk .wk-turn a:not([data-ui]){display:grid;align-content:start;gap:2px;padding:12px 16px 14px;border:1px solid var(--ui-rule);border-radius:8px;color:var(--ui-ink);text-decoration:none;line-height:1.35}
.ui-wk .wk-turn a:not([data-ui]):hover{border-color:var(--ui-heading)}
.wk-turn span{font-size:14px;color:var(--ui-muted)}
.wk-turn__next{grid-column:2;text-align:right}

/* A glossary word in a sentence, and its card (card 243) */
.ui-wk .wk-term{display:inline;font:inherit;color:inherit;text-decoration:underline dotted 2px;text-decoration-color:var(--ui-heading);text-underline-offset:.22em;cursor:help;border-radius:3px}
.ui-wk .wk-term:is(:hover,[data-open]){background:color-mix(in srgb,var(--ui-heading) 13%,transparent)}
.ui-wk .wk-term:focus-visible{outline:3px solid var(--ui-focus);outline-offset:2px}
.ui-wk .wk-card{position:fixed;inset:auto;margin:0;width:min(20rem,100vw - 16px);max-height:calc(100dvh - 16px);overflow-y:auto;padding:14px 16px 8px;border:1px solid var(--ui-rule);border-radius:10px;background:var(--ui-surface);color:var(--ui-ink);box-shadow:0 10px 28px -8px rgb(0 0 0 / .32);font:400 16px/1.5 var(--ui-body);text-align:left}
.wk-card:popover-open{display:grid;gap:4px;animation:wk-card .12s ease-out}
@keyframes wk-card{from{opacity:0}}
.wk-card__word{font-weight:650;font-size:17px}
.wk-card__foot{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 16px;margin-top:4px;border-top:1px solid var(--ui-rule)}
.ui-wk .wk-card__foot a:not([data-ui]){display:inline-flex;align-items:center;min-height:44px;font-size:15px;font-weight:650;text-underline-offset:3px}

/* The glossary page */
.wk-letters{display:flex;flex-wrap:wrap;gap:2px;margin-left:-10px}
.ui-wk .wk-letters a:not([data-ui]){display:grid;place-items:center;min-width:40px;height:44px;border-radius:8px;font-weight:650;text-decoration:none}
.ui-wk .wk-letters a:not([data-ui]):hover{background:color-mix(in srgb,var(--ui-ink) 6%,transparent);text-decoration:underline;text-underline-offset:3px}
.wk-glossary__find{display:grid;gap:6px}
.wk-glossary__find label{font-size:15px;font-weight:650}
.wk-letter{display:grid;grid-template-columns:minmax(0,1fr);gap:4px}
.wk-letter>h2{font-family:var(--ui-display);font-weight:var(--ui-display-weight);font-size:24px;line-height:1.3;color:var(--ui-muted);scroll-margin-top:16px}
.wk-letter dl{margin:0;display:grid}
.wk-entry{padding:14px 12px 16px;margin:0 -12px;border-top:1px solid var(--ui-rule);scroll-margin-top:16px}
.wk-entry[data-here]{background:color-mix(in srgb,var(--ui-heading) 9%,transparent);box-shadow:inset 3px 0 0 var(--ui-heading)}
.wk-entry dt{display:flex;flex-wrap:wrap;align-items:center;gap:0 8px;font-weight:650;font-size:1.06em}
.wk-entry dt:focus{outline:none}
.wk-entry dt:focus-visible{outline:3px solid var(--ui-focus);outline-offset:2px;border-radius:4px}
.wk-entry dd{margin:0;display:grid;gap:4px;justify-items:start}
.wk-entry__more,.wk-entry__also{font-size:.94em;color:var(--ui-muted)}
@media (hover:hover){.wk-entry .wk-h__link{opacity:0}.wk-entry:hover .wk-h__link,.wk-entry .wk-h__link:focus-visible{opacity:1}}
.ui-wk .wk-tree .wk-tree__glossary>a:not([data-ui]){display:flex;align-items:center;min-height:40px;padding:6px 8px 6px 26px;border-radius:8px;font-size:15.5px;font-weight:650;line-height:1.3;color:var(--ui-ink);text-decoration:none}
.ui-wk .wk-tree .wk-tree__glossary>a:not([data-ui]):hover{background:color-mix(in srgb,var(--ui-ink) 6%,transparent)}
.ui-wk .wk-tree .wk-tree__glossary>a[aria-current]:not([data-ui]){background:color-mix(in srgb,var(--ui-heading) 12%,transparent);box-shadow:inset 3px 0 0 var(--ui-heading);color:var(--ui-heading)}
.wk-home__words{font-size:16px;color:var(--ui-muted)}

/* Plain rows: related guides, the first page, what a search found */
.wk-rows{list-style:none;padding:0;display:grid}
.ui-wk .wk-rows a:not([data-ui]){display:grid;gap:1px;padding:7px 10px;margin:0 -10px;border-radius:8px;color:var(--ui-ink);text-decoration:none;line-height:1.45}
.ui-wk .wk-rows a:not([data-ui]):hover{background:color-mix(in srgb,var(--ui-ink) 6%,transparent)}
.wk-rows__title{color:var(--ui-heading);text-decoration:underline;text-decoration-color:color-mix(in srgb,var(--ui-heading) 35%,transparent);text-underline-offset:3px}
.wk-rows a:hover .wk-rows__title{text-decoration-color:currentColor}
.wk-rows__line{font-size:15px;color:var(--ui-muted)}
.wk-rows__where{font-size:13.5px;color:var(--ui-muted)}
.wk-rows mark{background:color-mix(in srgb,var(--ui-marker) 26%,transparent);color:var(--ui-ink);border-radius:2px;font-weight:650}
.wk-rows--roomy .wk-rows__title{font-weight:650}

/* Search */
.wk-search__box{display:flex;align-items:center;gap:8px;padding:0 6px 0 12px;border:1.5px solid var(--ui-muted);border-radius:10px;background:var(--ui-surface)}
.wk-search__box:focus-within{border-color:var(--ui-focus);box-shadow:0 0 0 2px var(--ui-focus)}
.wk-search__box svg{flex:none;font-size:25px;color:var(--ui-muted)}
.ui-wk .wk-search__box input{flex:1;min-width:0;height:50px;border:0;background:none;outline:none;font:inherit;color:var(--ui-ink)}
.wk-search__box input::placeholder{color:var(--ui-muted);opacity:1}
.ui-wk .wk-search__box button{display:grid;place-items:center;width:44px;height:44px;flex:none}
.wk-search__count{font-size:14px;color:var(--ui-muted);padding:12px 0 4px}
.ui-wk .wk-search__hits a:not([data-ui]){padding:10px}
.ui-wk .wk-search__hits a[aria-selected="true"]:not([data-ui]){background:color-mix(in srgb,var(--ui-heading) 11%,transparent);box-shadow:inset 3px 0 0 var(--ui-heading)}
.ui-wk .wk-search__hits[hidden]{display:none}

/* The first page */
.wk-home{max-width:68rem;margin:0 auto;padding:28px 16px 64px;display:grid;grid-template-columns:minmax(0,1fr);gap:20px}
.wk-home__top{display:grid;justify-items:start;gap:6px}
.wk-home__top h1{font-family:var(--ui-display);font-weight:var(--ui-display-weight);font-size:clamp(30px,2.4vw + 18px,42px);line-height:1.12;color:var(--ui-ink);margin-top:6px}
.wk-home__top p{font-size:18px;color:var(--ui-muted)}
.wk-home__missing{padding:12px 16px;border-left:4px solid var(--ui-heading);background:var(--ui-surface);border-radius:6px}
.wk-home__cols{display:grid;grid-template-columns:minmax(0,1fr);gap:36px;margin-top:8px}
.wk-home__main{display:grid;grid-template-columns:minmax(0,1fr);gap:36px;align-content:start}
.wk-home__sections{display:grid;gap:32px 40px}
.wk-home__side{align-self:start;padding:18px 20px 20px;border:1px solid var(--ui-rule);border-radius:10px;background:var(--ui-surface)}
.wk-home__side .wk-ask{margin-top:12px}
.wk-home .wk-link{margin-top:4px}
@container wiki (min-width:40rem){.wk-home__sections{grid-template-columns:repeat(2,minmax(0,1fr))}.wk-home{padding:40px 32px 96px}}
@container wiki (min-width:56rem){.wk-home__cols{grid-template-columns:minmax(0,1fr) 20rem;gap:56px}}

/* The sheets */
.ui-wk .wk-sheet{width:min(40rem,100vw);max-width:100vw;height:auto;max-height:min(44rem,88dvh);margin:8vh auto auto;padding:0;border:1px solid var(--ui-rule);border-radius:14px;background:var(--ui-paper);color:var(--ui-ink);overflow:hidden}
.ui-wk .wk-sheet[open]{display:flex}
.wk-sheet::backdrop{background:rgb(0 0 0 / .45)}
.wk-sheet__in{flex:1;min-width:0;min-height:0;overflow-y:auto;padding:0 18px 24px}
.wk-sheet__head{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;background:var(--ui-paper);padding:8px 0}
.wk-sheet__head h2{font:650 17px/1.4 var(--ui-body)}
.ui-wk .wk-sheet__head button{display:grid;place-items:center;width:44px;height:44px;margin-right:-10px;font-size:25px;border-radius:8px}
.ui-wk .wk-sheet__print{margin-top:20px;min-height:44px}
.ui-wk .wk-sheet .wk-tree li li>a:not([data-ui]){min-height:44px;font-size:16px}
.ui-wk .wk-sheet .wk-tree button{min-height:46px;font-size:16.5px}
.ui-wk .wk-sheet .wk-tree .wk-toc li>a:not([data-ui]){min-height:0;padding-block:9px;font-size:15px}
@media (max-width:640px){.ui-wk .wk-sheet{width:100vw;height:90dvh;max-height:90dvh;margin:auto 0 0;border-width:1px 0 0;border-radius:16px 16px 0 0}}

/* In a side panel: everything a size down */
[data-panel].wk-article{font-size:16px}
[data-panel] .wk-top h1{font-size:23px}
[data-panel] .wk-top__lead{font-size:16.5px}
[data-panel] .wk-h h2{font-size:20px}

/* Narrow page: a table stacks, its first cell becoming the row's title */
@container wkpage (max-width:34rem){
  .wk-table,.wk-table tbody,.wk-table tr,.wk-table td{display:block}
  .wk-table thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
  .wk-table tr{padding:12px 0;border-bottom:1px solid var(--ui-rule)}
  .wk-table :is(td,td:first-child){border:0;padding:0}
  .wk-table td:first-child{font-weight:650}
  .wk-table td+td{margin-top:4px}
  .wk-table__label{display:block;font-size:13.5px;color:var(--ui-muted)}
  .wk-table td:nth-child(2):last-child .wk-table__label{display:none}
  .wk-fold__body{padding-left:16px}
}
@container wkpage (max-width:28rem){.wk-turn{grid-template-columns:minmax(0,1fr)}.wk-turn__next{grid-column:1}.wk-where a{margin-left:0;flex-basis:100%}}
@media (prefers-reduced-motion:reduce){.wk-tree button svg,.wk-fold>summary>svg{transition:none}.wk-card:popover-open{animation:none}}

/* On paper: the open guide, black on white, fold-outs open, nothing to press */
.wk-letterhead strong{display:block;font-size:14pt}
@media print{
  .wk-letterhead{border-bottom:1.5pt solid #000;padding-bottom:6pt}
  html:has([data-kit-print]),body:has([data-kit-print]),body :has([data-kit-print]){display:block!important;position:static!important;width:auto!important;max-width:none!important;height:auto!important;min-height:0!important;max-height:none!important;margin:0!important;padding:0!important;overflow:visible!important;transform:none!important;background:#fff!important;border:0!important;contain:none!important;container-type:normal!important}
  body:has([data-kit-print])>:not(:has([data-kit-print])):not(style),body :has([data-kit-print])>:not(:has([data-kit-print])):not([data-kit-print]):not(style){display:none!important}
  [data-kit-print],[data-kit-print] .ncs-ui{--ui-ink:#000!important;--ui-muted:#333!important;--ui-heading:#000!important;--ui-paper:#fff!important;--ui-surface:#fff!important;--ui-rule:#999!important;--chip-border:#666!important;color:#000!important}
  [data-kit-noprint]{display:none!important}
  .wk-article{font-size:11pt;container-type:normal}
  .wk-top h1{font-size:22pt}.wk-top__lead{font-size:13pt}.wk-h h2{font-size:15pt}
  .wk-callout{background:#fff!important;border:1pt solid #666;border-left:4pt solid #000!important;--wk-tone:#000!important}
  .wk-steps>li,.wk-copy,.wk-ready,.wk-callout,.wk-checks li,.wk-table tr,.ui-shot{break-inside:avoid}
  .wk-h{break-after:avoid}
  .wk-top>:first-child:not(h1){display:none}
  .wk-steps__n .ui-stone>svg{display:none}
  .wk-steps__n .ui-stone{border:1pt solid #000;border-radius:50%}
  .wk-steps__n .ui-stone>b{color:#000!important}
  .ui-wk .wk-term{text-decoration:none;background:none}
  .ui-wk .wk-card{display:none}
  .wk-words{border-top:1pt solid #999;padding-top:8pt}
  .wk-words h2{font-size:13pt;margin-bottom:4pt}
  .wk-words dl{margin:0}.wk-words dl>div{break-inside:avoid;margin-top:4pt}
  .wk-words :is(dt,dd){display:inline;margin:0}.wk-words dt{font-weight:700}.wk-words dt::after{content:': '}
  .wk-entry{break-inside:avoid;padding:6pt 0;margin:0}.wk-entry[data-here]{background:none;box-shadow:none}
  .wk-letter>h2{break-after:avoid}
  .wk-fold>summary>svg{display:none}
  .wk-fold{border:0;border-top:1pt solid #999;border-radius:0}
  .wk-fold>summary{padding:6pt 0;min-height:0}
  .wk-fold__body{padding:0 0 6pt}
}
`;
