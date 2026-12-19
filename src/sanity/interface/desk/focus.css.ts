// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Content on a wide screen: no list column that repeats the sidebar
// =============================================================================
// Scoped to the interface's shell on a wide screen ([data-si-shell][data-wide], the
// same rule that shows the sidebar), so phones keep Sanity's one-pane-at-a-time
// view and its Back button untouched.
//
//   1. The root "Content" list hides once anything is open beside it: the sidebar
//      lists the same collections.
//   2. A folder list ("Posts": Start here, Posts, Series...) hides while its
//      main table is open beside it: the table's own header carries those links
//      (CollectionTableView's section row). Next to a secondary list (Series,
//      Redirects) the folder stays, so you can still move between them.
//   3. Each hidden pane's divider (the 9px resize handle after it) hides with it.
//
// The table then fills the canvas. A document opened from it goes into Sanity's own
// focus mode (src/sanity/interface/editor/FocusBar.tsx), so it takes the whole canvas too.
// The selectors lean on Sanity's data-testid / data-ui names (PaneLayout,
// structure-tool-list-pane, pane, Layer); after a Sanity upgrade, look once.
// =============================================================================

const W = '[data-si-shell][data-wide] [data-ui="PaneLayout"]';
const ROOT = `${W} > [data-testid="structure-tool-list-pane"]:first-child:has(~ [data-testid])`;
const FOLDER = `${W} > [data-testid="structure-tool-list-pane"]:has(~ [data-testid="pane"] [data-si-collection])`;

// 4. In focus mode Sanity draws its own small grey breadcrumb in the document's header
//    ("Content / Posts / Untitled", buttons). The editor's own bar (FocusBar.tsx) says
//    the same with the site's names and a real link, so Sanity's hides while ours shows.
const SANITY_CRUMB = `[data-si-shell][data-wide] [data-testid="document-pane"]:has(.fb-back) [data-testid="document-header-breadcrumb"]`;

// 4b. The breadcrumb's strip then holds nothing, unless it has a button of its own.
const CRUMB_STRIP = `[data-si-shell][data-wide] [data-testid="document-pane"]:has(.fb-back) [data-testid="pane-header"]:not(:has(button:not([data-testid="document-header-breadcrumb"] button)))`;

// 5. Sanity draws the document title again at the top of the form (a small type label, then a big
//    title). The bar already carries the title, so the form begins with the bar (E1).
const FORM_TITLE = `[data-si-shell] [data-testid="form-view"]:has(.fb) div:has(> [data-testid="document-panel-document-title"])`;

// 5b. With that title gone, the form's own top padding is only a hole above the bar.
const FORM_TOP = `[data-si-shell][data-wide] [data-testid="document-panel-scroller"] div:has(> div > div > [data-ui="Box"] > .ncs-ui > .fb)`;

// 6. A table pane (a collection) has a thin header strip that only repeats its name: the top bar
//    says it, and so does the table's big heading. It hides on a wide screen, unless it holds a
//    real control (a button), in which case it stays.
const TABLE_HEADER = `[data-si-shell][data-wide] [data-testid="pane"]:has([data-si-collection]) [data-testid="pane-header"]:not(:has(button))`;

// 8. Phones: the table's pane Box is overflow:auto but as tall as its content, so the floating bulk bar
//    (position:sticky, bottom) stuck to the end of the whole list, off screen at 1345px on a 812px phone.
//    Letting that Box overflow lets the bar stick to the pane that really scrolls.
const TABLE_BOX = `[data-si-shell]:not([data-wide]) [data-ui="Box"]:has(> .ncs-ui > .ct)`;

// 9. Sanity's Published / Draft chips say what the bar's one status pill already says, and the
//    footer's Publish is the bar's Publish again. The chips go. On a wide screen the footer button
//    keeps its place but is not seen (FocusBar.tsx reads and presses it, and Sanity hangs its
//    confirm boxes on it). On a phone it is the other way round: the footer's Publish stays,
//    under the thumb, and the bar's is not drawn.
const VERSION_CHIPS = `[data-si-shell] [data-testid="document-pane"]:has(.fb) [data-testid="document-perspective-list"]`;
const FOOT_PUBLISH = `[data-si-shell][data-wide] [data-testid="document-pane"]:has(.fb-publish:not([data-pending])) [data-testid="pane-footer"] button[data-testid^="action-publish"]`;

export const FOCUS_CSS = `
[data-si-shell]:not([data-wide]) .fb-publish{display:none}
[data-si-shell]:not([data-wide]) .fb{position:static;min-height:0}
[data-si-shell]:not([data-wide]) .fb-go{margin-left:0}
${ROOT},
${ROOT} + [data-ui="Layer"],
${FOLDER},
${FOLDER} + [data-ui="Layer"],
${SANITY_CRUMB},
${CRUMB_STRIP},
${FORM_TITLE},
${VERSION_CHIPS},
${TABLE_HEADER}{display:none !important}
${FOOT_PUBLISH}{visibility:hidden !important}
${FORM_TOP}{padding-top:8px !important}
${TABLE_BOX}{overflow:visible !important}
/* 7. The permanent Delete is last in a document's actions menu, under a divider. Sanity's menu
   has no divider call for an action, so it is drawn here; the menu is in a portal, so the rule is
   not scoped to the shell. the interface's Delete label is the stock one: "Delete". */
[data-testid="action-Delete"]{position:relative;margin-top:10px !important}
[data-testid="action-Delete"]::before{content:"";position:absolute;left:4px;right:4px;top:-6px;border-top:1px solid var(--card-border-color,#e6ddd3)}
`;
