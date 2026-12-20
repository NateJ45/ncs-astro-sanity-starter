// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// A collection as a full-width table
// =============================================================================
// The drawing half of the collection tables: no Sanity reads in here. The pane that feeds it real
// documents and links each row to the editor is CollectionPane.tsx; the logic (rows, tabs,
// search, sorting) is src/lib/studio-collections.ts.
//
// Layout follows the pane's own width, not the screen's, because the editor opens in a pane to
// its right and the list gets narrow on a laptop: 960px and up shows every column; 700 to 960
// drops the "extra" column; under 700 each row is a stacked card (title, status, date).
// Rows are 52px. A row is one link (the title) stretched over the whole row, so it is one tab
// stop, and the open document's row is tinted.
// =============================================================================
import { Fragment, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from '@sanity/icons/Close';
import { AddIcon } from '@sanity/icons/Add';
import { SearchIcon } from '@sanity/icons/Search';
import { ArrowDownIcon } from '@sanity/icons/ArrowDown';
import { ArrowUpIcon } from '@sanity/icons/ArrowUp';
import { ChevronDownIcon } from '@sanity/icons/ChevronDown';
import { EllipsisHorizontalIcon } from '@sanity/icons/EllipsisHorizontal';
import { ArrowRightIcon } from '@sanity/icons/ArrowRight';
import { LaunchIcon } from '@sanity/icons/Launch';
import { PublishIcon } from '@sanity/icons/Publish';
import { TrashIcon } from '@sanity/icons/Trash';
import { Menu, MenuButton, MenuDivider, MenuItem } from '@sanity/ui/menu';
import {
  EmptyState,
  KitAction,
  KitLoading,
  KitNotice,
  KitScope,
  useLookTokens,
} from '../../kit/ui';
import { ROW_PICTURE_CSS, RowPicture } from './RowPicture';
import { PAGE_PICTURE_CSS } from '../ui/PagePicture';
import { picturesOn } from '../../../lib/studio-interface';
import type { DocState } from '../../../lib/studio-status';
import { StatusPill } from '../ui/status';
import { atScale } from '../ui/vars';
import {
  bulkChoices,
  headerCheck,
  liveHref,
  needsTrashConfirm,
  pruneSelection,
  rowMenuItems,
  type RowMenuAction,
  selectedRows,
  selectedText,
  toggleAll,
  toggleId,
  trashConfirmText,
  countNoun,
} from '../../../lib/studio-bulk';
import {
  emptyCopy,
  tabsFor,
  filterRows,
  nextSort,
  sortRows,
  sortWords,
  tabCounts,
  type CollectionDef,
  type CollectionRow,
  type SortDir,
  type SortKey,
} from '../../../lib/studio-collections';

/** One link in the section row: a desk address, already turned into an href and a click. */
export interface CollectionNavLink {
  label: string;
  href: string;
  onClick: (e: { preventDefault: () => void; metaKey?: boolean; ctrlKey?: boolean }) => void;
  /** This is the table on screen. */
  current?: boolean;
}

/**
 * The folder's lists, drawn as a row under the title, this table marked; a `menu` entry is
 * one button that opens a short list.
 */
export interface CollectionNav {
  sections: (CollectionNavLink | { label: string; menu: CollectionNavLink[] })[];
}

export interface CollectionTableViewProps {
  /** The folder's other lists, in a row under the title. Leave it out for none. */
  nav?: CollectionNav;
  def: CollectionDef;
  /** null while loading. */
  rows: CollectionRow[] | null;
  /** The read failed (no connection, or not signed in). */
  error?: boolean;
  /** The published id of the document open in the editor pane, if any. */
  openId?: string | null;
  /** Wraps the title in the link that opens the document. */
  renderLink: (row: CollectionRow, children: ReactNode, className: string) => ReactNode;
  onNew: () => void;
  /**
   * The site's public address ("https://example.com"), for each row menu's "View on the
   * website". Leave it out and that item is not offered.
   */
  siteUrl?: string;
  /**
   * Bulk select. Leave it out and the table has no checkboxes. Each handler does the work and
   * answers true when it went through (the table then clears the ticks); the pane that owns
   * them shows its own toast.
   */
  bulk?: {
    /** This type may go to the Trash (kit.config.ts trashTypes). */
    canTrash: boolean;
    onPublish: (ids: string[]) => Promise<boolean>;
    onTrash: (ids: string[]) => Promise<boolean>;
  };
}

type Mode = 'wide' | 'mid' | 'cards';

/** The pane's own width decides the layout. */
function useMode(): [React.RefObject<HTMLDivElement | null>, Mode] {
  const ref = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>('wide');
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const pick = (w: number): Mode => (w < 700 ? 'cards' : w < 960 ? 'mid' : 'wide');
    setMode(pick(el.getBoundingClientRect().width));
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w) setMode(pick(w));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, mode];
}

const CSS = `
.ct-check{position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;margin:0 0 0 -10px;cursor:pointer}
.ct-check input{appearance:none;-webkit-appearance:none;box-sizing:border-box;width:22px;height:22px;margin:0;border:2px solid var(--ui-muted);border-radius:6px;background:var(--ui-surface) center/16px no-repeat;cursor:pointer}
.ct-check input:hover{border-color:var(--ui-heading)}
.ct-check input:checked,.ct-check input:indeterminate{border-color:var(--ui-heading);background-color:var(--ui-heading)}
.ct-check input:checked{background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><path d='M3.5 8.5l3 3 6-7' fill='none' stroke='white' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/></svg>")}
.ct-check input:indeterminate{background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><path d='M3.5 8h9' fill='none' stroke='white' stroke-width='2.2' stroke-linecap='round'/></svg>")}
.ct-check input:focus-visible{outline:3px solid var(--ui-focus);outline-offset:2px}
.ct-row[data-picked=true],.ct-body .ct-row[data-picked=true]:hover{background:color-mix(in srgb,var(--ui-heading) 10%,var(--ui-surface))}
.ct-bar-float{position:sticky;bottom:16px;z-index:5;justify-self:center;box-sizing:border-box;max-width:calc(100% - 8px);display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px 8px;padding:8px 8px 8px 18px;border-radius:999px;background:var(--ui-heading);color:var(--ui-paper);box-shadow:0 8px 28px rgba(0,0,0,.28);font:650 15px/1.2 var(--ui-body)}
.ct-bar-float output{margin-right:6px;white-space:nowrap}
.ct-bar-float button{min-height:40px;padding:0 16px;border:1px solid color-mix(in srgb,var(--ui-paper) 55%,transparent);border-radius:999px;background:transparent;color:inherit;font:650 15px/1 var(--ui-body);cursor:pointer;white-space:nowrap}
.ct-bar-float button:hover:not(:disabled){background:color-mix(in srgb,var(--ui-paper) 16%,transparent)}
.ct-bar-float button:disabled{opacity:.55;cursor:default}
.ct-bar-float button:focus-visible{outline:3px solid var(--ui-paper);outline-offset:2px}
.ct-bar-float .ct-bar-go{background:var(--ui-paper);color:var(--ui-heading);border-color:var(--ui-paper)}
.ct-bar-float .ct-bar-go:hover:not(:disabled){background:color-mix(in srgb,var(--ui-paper) 88%,var(--ui-heading))}
.ct-bar-float .ct-bar-x{display:inline-flex;align-items:center;justify-content:center;width:40px;padding:0}
.ct-bar-float .ct-bar-x svg{font-size:22px}
.ct-veil{position:fixed;inset:0;z-index:100000;display:grid;place-items:center;padding:16px;background:rgba(0,0,0,.5)}
.ct-dialog{box-sizing:border-box;width:min(100%,420px);padding:22px 22px 18px;border-radius:var(--ui-radius);background:var(--ui-surface);color:var(--ui-ink);box-shadow:0 18px 60px rgba(0,0,0,.35);font-family:var(--ui-body);display:grid;gap:16px}
.ct-dialog p{margin:0;font-size:17px;line-height:1.55}
.ct-dialog-go{display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end}
.ct-dialog-go button{min-height:44px;padding:0 18px;border-radius:var(--si-r-sm);border:1px solid var(--ui-heading);background:transparent;color:var(--ui-heading);font:650 15px/1 var(--ui-body);cursor:pointer}
.ct-dialog-go .ct-dialog-yes{background:var(--ui-heading);color:var(--ui-paper)}
.ct-dialog-go button:focus-visible{outline:3px solid var(--ui-focus);outline-offset:2px}
.ct[data-mode=cards] .ct-bar-float{bottom:10px;padding-left:14px}
.ct[data-mode=cards] .ct-c-check{grid-area:check;align-self:center}
.ct{display:grid;grid-template-columns:minmax(0,1fr);gap:18px;box-sizing:border-box;width:100%;padding:clamp(14px,2.2vw,28px);max-width:1500px;margin:0 auto;font-family:var(--ui-body);color:var(--ui-ink)}
.ct .ui-action{border-radius:var(--si-r-sm)}
.ct-head{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px}
.ct-title{margin:0;font-family:var(--ui-display);font-weight:var(--ui-display-weight);font-size:clamp(26px,2vw + 14px,36px);line-height:1.1;color:var(--ui-heading)}
.ct-count{padding:2px 10px;border-radius:999px;background:var(--ui-paper);border:1px solid var(--ui-rule);font-size:14px;font-weight:650;color:var(--ui-muted)}
.ct-head>[data-tour=table-new]{margin-left:auto}
.ct-nav{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:4px 16px;margin-top:-6px;border-bottom:1px solid var(--ui-rule)}
.ct-nav-list{display:flex;flex-wrap:wrap;gap:0 2px;margin:0;padding:0;list-style:none;min-width:0}
.ct-nav-link{box-sizing:border-box;display:inline-flex;align-items:center;gap:4px;min-height:44px;padding:0 12px;margin-bottom:-1px;border:0;border-bottom:3px solid transparent;background:transparent;color:var(--ui-muted);font:650 15px/1.2 var(--ui-body);text-decoration:none;cursor:pointer;white-space:nowrap}
.ct-nav-list li:first-child .ct-nav-link{padding-left:2px}
.ct-nav-link:hover{color:var(--ui-ink);border-bottom-color:var(--ui-rule)}
.ct-nav-link[aria-current=page]{color:var(--ui-heading);border-bottom-color:var(--ui-heading);cursor:default}
.ct-nav-link:focus-visible,.ct-nav-menu a:focus-visible{outline:3px solid var(--ui-focus);outline-offset:-3px;border-radius:6px}
.ct-nav-btn svg{font-size:18px;transition:transform .15s ease}
.ct-nav-btn[aria-expanded=true]{color:var(--ui-ink)}
.ct-nav-btn[aria-expanded=true] svg{transform:rotate(180deg)}
.ct-nav-menuwrap{position:relative}
.ct-nav-menu{position:absolute;z-index:20;top:calc(100% + 4px);left:0;min-width:230px;margin:0;padding:6px;list-style:none;border:1px solid var(--ui-rule);border-radius:var(--ui-radius);background:var(--ui-surface);box-shadow:0 10px 30px rgba(0,0,0,.16)}
.ct-nav-menu a{display:flex;align-items:center;min-height:42px;padding:0 12px;border-radius:6px;color:var(--ui-ink);font-size:15px;font-weight:600;text-decoration:none}
.ct-nav-menu a:hover{background:var(--ui-paper);color:var(--ui-heading)}
@media (prefers-reduced-motion:reduce){.ct-nav-btn svg{transition:none}}
.ct[data-mode=cards] .ct-nav-link{padding:0 9px;font-size:14.5px}
.ct-nav{position:relative}
.ct[data-mode=cards] .ct-nav-menuwrap{position:static}
.ct[data-mode=cards] .ct-nav-menu{left:0;right:0;min-width:0;top:auto;margin-top:4px}
.ct-bar{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;justify-content:space-between}
.ct-tabs{display:flex;gap:4px;flex-wrap:wrap}
.ct-tab{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:0 14px;border:1px solid transparent;border-radius:999px;background:transparent;color:var(--ui-muted);font:650 15px/1 var(--ui-body);cursor:pointer}
.ct-tab:hover{background:var(--ui-paper);color:var(--ui-ink)}
.ct-tab[aria-selected=true],.ct-tab[aria-pressed=true]{background:var(--ui-heading);color:var(--ui-paper)}
.ct-tab:focus-visible,.ct-sort:focus-visible,.ct-search input:focus-visible,.ct-select:focus-visible{outline:3px solid var(--ui-focus);outline-offset:2px}
.ct-tab small{font:650 13px/1 var(--ui-body);padding:3px 7px;border-radius:999px;background:color-mix(in srgb,currentColor 14%,transparent)}
.ct-tools{display:flex;gap:10px;align-items:center;flex:1 1 240px;justify-content:flex-end;min-width:0}
.ct-search{position:relative;flex:1 1 220px;max-width:340px;min-width:0}
.ct-search svg{position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:20px;color:var(--ui-muted);pointer-events:none}
.ct-search input{box-sizing:border-box;width:100%;min-height:42px;padding:0 12px 0 38px;border:1px solid var(--ui-rule);border-radius:var(--ui-radius);background:var(--ui-surface);color:var(--ui-ink);font:400 16px/1.2 var(--ui-body)}
.ct-select{display:none;min-height:42px;padding:0 10px;border:1px solid var(--ui-rule);border-radius:var(--ui-radius);background:var(--ui-surface);color:var(--ui-ink);font:400 15px var(--ui-body)}
.ct-table{border:1px solid var(--ui-rule);border-radius:var(--ui-radius);background:var(--ui-surface);overflow:hidden}
.ct-row{box-sizing:border-box;position:relative;display:grid;grid-template-columns:var(--ct-cols);align-items:center;gap:0 16px;min-height:52px;padding:0 16px;border-top:1px solid var(--ui-rule);content-visibility:auto;contain-intrinsic-size:auto 52px}
.ct-row--head{min-height:44px;border-top:0;background:var(--ui-paper);content-visibility:visible}
.ct-body .ct-row:hover{background:color-mix(in srgb,var(--ui-heading) 6%,var(--ui-surface))}
.ct-row[data-open=true],.ct-body .ct-row[data-open=true]:hover{background:var(--ct-tint);box-shadow:inset 4px 0 0 var(--ui-heading)}
.ct-row:focus-within{outline:3px solid var(--ui-focus);outline-offset:-3px}
.ct-cell{min-width:0;font-size:15px;line-height:1.3}
.ct-muted{color:var(--ui-muted)}
.ct-hcell{font-size:12.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ui-muted)}
.ct-sort{display:inline-flex;align-items:center;gap:4px;margin:0 0 0 -8px;padding:6px 8px;border:0;border-radius:6px;background:transparent;color:inherit;font:inherit;letter-spacing:inherit;text-transform:inherit;cursor:pointer}
.ct-sort:hover{background:color-mix(in srgb,var(--ui-heading) 8%,transparent);color:var(--ui-ink)}
.ct-sort[data-active=true]{color:var(--ui-heading)}
.ct-sort svg{font-size:16px}
.ct-name{display:flex;align-items:center;gap:12px;min-width:0}
.ct-thumb{flex:none;width:36px;height:36px;border-radius:6px;object-fit:cover;background:var(--ui-paper);border:1px solid var(--ui-rule)}
.ct-thumb--none{display:block}
.ct-text{min-width:0;display:grid;gap:2px}
.ct-link{display:block;min-width:0}
.ct-link a{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ui-ink);font-weight:650;font-size:16px;text-decoration:none}
.ct-link a::after{content:"";position:absolute;inset:0}
.ct-row:hover .ct-link a{color:var(--ui-heading);text-decoration:underline}
.ct-addr{font-size:13px;color:var(--ui-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ct-clip{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ct-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.ct-c-menu{display:flex;justify-content:flex-end}
.ct-menu-btn{position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:40px;height:40px;margin:0 -8px 0 0;padding:0;border:0;border-radius:8px;background:transparent;color:var(--ui-muted);cursor:pointer}
.ct-menu-btn svg{font-size:26px}
.ct-menu-btn:hover,.ct-menu-btn[aria-expanded=true]{background:color-mix(in srgb,var(--ui-heading) 10%,transparent);color:var(--ui-heading)}
.ct-menu-btn:focus-visible{outline:3px solid var(--ui-focus);outline-offset:-3px;opacity:1}
@media (hover:hover) and (pointer:fine){
.ct:not([data-mode=cards]) .ct-menu-btn{opacity:0}
.ct:not([data-mode=cards]) .ct-row:hover .ct-menu-btn,.ct:not([data-mode=cards]) .ct-row:focus-within .ct-menu-btn,.ct:not([data-mode=cards]) .ct-menu-btn[aria-expanded=true]{opacity:1}
}
.ct-empty{padding:28px 20px;text-align:center;color:var(--ui-muted);font-size:16px;display:grid;gap:10px;justify-items:center}
.ct-empty button{border:0;background:transparent;color:var(--ui-heading);font:650 15px var(--ui-body);text-decoration:underline;cursor:pointer;min-height:40px}
.ct[data-mode=mid] .ct-x{display:none}
.ct[data-mode=cards] .ct-row--head{display:none}
.ct[data-mode=cards] .ct-select{display:block}
.ct[data-mode=cards] .ct-row[data-bulk=true]{grid-template-columns:30px minmax(0,1fr) auto 40px;grid-template-areas:"check name state menu" "check date date menu";gap:2px 8px}
.ct[data-mode=cards] .ct-row{grid-template-columns:minmax(0,1fr) auto 40px;grid-template-areas:"name state menu" "date date menu";gap:2px 8px;padding:12px 6px 12px 14px;min-height:52px;align-items:start}
.ct[data-mode=cards] .ct-c-menu{grid-area:menu;align-self:center}
.ct[data-mode=cards] .ct-menu-btn{margin:0}
.ct[data-mode=cards] .ct-c-name{grid-area:name}
.ct[data-mode=cards] .ct-c-state{grid-area:state}
.ct[data-mode=cards] .ct-c-date{grid-area:date;padding-left:48px;font-size:14px;color:var(--ui-muted)}
.ct[data-mode=cards] .ct-c-date:empty{display:none}
.ct[data-mode=cards] .ct-c-x,.ct[data-mode=cards] .ct-c-upd{display:none}
.ct[data-mode=cards] .ct-tools{flex-basis:100%;justify-content:stretch}
.ct[data-mode=cards] .ct-tools--view{flex-wrap:wrap}
.ct-tools .ct-tabs{flex:none}
.ct[data-mode=cards] .ct-tools .ct-tabs{flex-basis:100%}
.ct[data-mode=cards] .ct-search{max-width:none}
.ct[data-mode=cards] .ct-head>[data-tour=table-new]{margin-left:0;flex:1 1 100%}
.ct[data-mode=cards] .ct-head .ui-action{flex:1 1 100%;justify-content:center;min-height:48px}
.ct[data-mode=cards] .ct-tab{min-height:44px;padding:0 9px;gap:5px;font-size:14px}
.ct[data-mode=cards] .ct-tabs{gap:0;flex-wrap:nowrap;max-width:100%;overflow-x:auto}
.ct[data-mode=cards] .ct-tab small{padding:3px 6px}
`;

/**
 * "Move 3 posts to Trash?" A small centred dialog over everything (a portal to the page, so
 * the pane's own scrolling cannot clip it). Focus starts on the safe button, Tab stays inside,
 * Esc or "No" closes it.
 */
function TrashConfirm({
  text,
  yes,
  onYes,
  onNo,
}: {
  text: string;
  yes: string;
  onYes: () => void;
  onNo: () => void;
}) {
  const no = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const textId = useId();
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    no.current?.focus();
    return () => before?.focus?.();
  }, []);
  if (typeof document === 'undefined') return null;
  return createPortal(
    <KitScope>
      <style>{CSS}</style>
      <div className="ct-veil" onMouseDown={(e) => e.target === e.currentTarget && onNo()}>
        <div
          ref={card}
          className="ct-dialog"
          role="alertdialog"
          aria-modal="true"
          aria-describedby={textId}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation();
              onNo();
            } else if (e.key === 'Tab') {
              const btns = card.current?.querySelectorAll('button');
              if (!btns?.length) return;
              const first = btns[0];
              const last = btns[btns.length - 1];
              if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
              } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
              }
            }
          }}
        >
          <p id={textId}>{text}</p>
          <div className="ct-dialog-go">
            <button type="button" ref={no} onClick={onNo}>
              No, keep them
            </button>
            <button type="button" className="ct-dialog-yes" onClick={onYes}>
              {yes}
            </button>
          </div>
        </div>
      </div>
    </KitScope>,
    document.body,
  );
}

/**
 * The folder's other lists as a quiet row of links under the title ("Posts · Categories ·
 * Page settings"), so they no longer need a column of their own. Underlined,
 * not filled, so it never reads as the status tabs below it. A menu entry is a button that
 * drops a short list (Esc or a click elsewhere closes it, focus goes back to the button).
 */
function SectionNav({ nav, label }: { nav: CollectionNav; label: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const menuId = useId();
  useEffect(() => {
    if (open === null) return;
    const away = (e: Event) => {
      if (!navRef.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [open]);
  const closeMenu = (i: number) => {
    setOpen(null);
    navRef.current?.querySelector<HTMLButtonElement>(`[data-menu="${i}"]`)?.focus();
  };
  return (
    <nav ref={navRef} className="ct-nav" aria-label={`More in ${label}`} data-tour="table-nav">
      <ul className="ct-nav-list">
        {nav.sections.map((s, i) =>
          'menu' in s ? (
            <li
              key={s.label}
              className="ct-nav-menuwrap"
              onKeyDown={(e) => {
                if (e.key === 'Escape' && open === i) {
                  e.stopPropagation();
                  closeMenu(i);
                }
              }}
            >
              <button
                type="button"
                className="ct-nav-link ct-nav-btn"
                data-menu={i}
                aria-expanded={open === i}
                aria-controls={`${menuId}-${i}`}
                onClick={() => setOpen(open === i ? null : i)}
              >
                {s.label}
                <ChevronDownIcon aria-hidden />
              </button>
              {open === i && (
                <ul className="ct-nav-menu" id={`${menuId}-${i}`}>
                  {s.menu.map((m) => (
                    <li key={m.label}>
                      <a
                        href={m.href}
                        onClick={(e) => {
                          setOpen(null);
                          m.onClick(e);
                        }}
                      >
                        {m.label}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ) : (
            <li key={s.label}>
              {s.current ? (
                <span className="ct-nav-link" aria-current="page">
                  {s.label}
                </span>
              ) : (
                <a className="ct-nav-link" href={s.href} onClick={s.onClick}>
                  {s.label}
                </a>
              )}
            </li>
          ),
        )}
      </ul>
    </nav>
  );
}

/** The states with a page on the website to take a picture of. */
const PICTURED: ReadonlySet<DocState> = new Set(['live', 'changes']);

export function CollectionTableView({
  def,
  rows,
  error,
  openId,
  renderLink,
  onNew,
  bulk: bulkActions,
  nav,
  siteUrl,
}: CollectionTableViewProps) {
  // A list an import writes is for reading: no ticks, no New, nothing to publish or bin from here.
  const bulk = def.readOnly ? undefined : bulkActions;
  const t = useLookTokens();
  const [wrap, mode] = useMode();
  // A table whose documents each have a page on the website shows a small picture of it. Phones
  // skip it (each one is a real page load), and a site can turn it off (`pictures: false`).
  // A table whose rows have their own photo shows only that one, unless the site says otherwise.
  const pictures =
    Boolean(def.addressPrefix) && def.pagePicture !== false && mode !== 'cards' && picturesOn();
  const [tab, setTab] = useState<string>(def.defaultTab ?? tabsFor(def)[0].key);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>(
    def.tabSort?.[def.defaultTab ?? 'all'] ?? def.defaultSort,
  );
  const [own, setOwn] = useState(Boolean(def.view?.first));
  const OwnView = own ? def.view?.component : undefined;
  const tabs = tabsFor(def);
  const pickTab = (key: string) => {
    setTab(key);
    const next = def.tabSort?.[key];
    if (next) setSort(next);
  };

  const counts = useMemo(() => (rows ? tabCounts(rows, def) : null), [rows, def]);
  const shown = useMemo(
    () => (rows ? sortRows(filterRows(rows, tab, query), sort.key, sort.dir) : []),
    [rows, tab, query, sort],
  );

  // Bulk select: the ticked ids (only rows on screen stay ticked), the busy flag and the
  // "move several to Trash?" dialog.
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState<null | 'publish' | 'trash'>(null);
  const [asking, setAsking] = useState(false);
  const shownIds = useMemo(() => shown.map((r) => r.id), [shown]);
  useEffect(() => setPicked((p) => pruneSelection(p, shownIds)), [shownIds]);
  const pickedRows = useMemo(() => selectedRows(shown, picked), [shown, picked]);
  const choices = bulkChoices(pickedRows, def.type, bulk?.canTrash ? { [def.type]: '' } : {});
  const check = headerCheck(shownIds, picked);
  const headRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (headRef.current) headRef.current.indeterminate = check === 'some';
  }, [check, mode]);
  const groupId = useId();

  const runPublish = async () => {
    if (!bulk || busy) return;
    setBusy('publish');
    const ok = await bulk.onPublish(
      pickedRows.filter((r) => r.state === 'draft' || r.state === 'changes').map((r) => r.id),
    );
    setBusy(null);
    if (ok) setPicked(new Set());
  };
  const runTrash = async () => {
    if (!bulk || busy) return;
    setAsking(false);
    setBusy('trash');
    const ok = await bulk.onTrash(pickedRows.map((r) => r.id));
    setBusy(null);
    if (ok) setPicked(new Set());
  };
  const clearPicked = () => setPicked(new Set());

  // One row's "..." menu. Open clicks the row's own title link (so it opens exactly as a click
  // does); Publish and Move to Trash are the bulk handlers called with one id, so the toast and
  // its Undo are the same. A single item never asks "are you sure" (needsTrashConfirm).
  const runOne = async (action: RowMenuAction, row: CollectionRow) => {
    if (action === 'open') {
      const rowEl = Array.from(
        wrap.current?.querySelectorAll<HTMLElement>('.ct-row[data-row-id]') ?? [],
      ).find((el) => el.dataset.rowId === row.id);
      rowEl?.querySelector<HTMLAnchorElement>('.ct-link a')?.click();
      return;
    }
    if (!bulk || busy) return;
    if (action === 'publish') {
      setBusy('publish');
      await bulk.onPublish([row.id]);
    } else if (action === 'trash') {
      setBusy('trash');
      await bulk.onTrash([row.id]);
    }
    setBusy(null);
    setPicked((p) => (p.has(row.id) ? toggleId(p, row.id) : p));
  };
  const menuIcons = {
    open: ArrowRightIcon,
    view: LaunchIcon,
    publish: PublishIcon,
    trash: TrashIcon,
  } as const;
  const rowMenu = (r: CollectionRow, first: boolean) => {
    const items = rowMenuItems(r, {
      canPublish: Boolean(bulk),
      canTrash: Boolean(bulk?.canTrash),
      canView: Boolean(siteUrl) && !def.privateIds,
    });
    return (
      <MenuButton
        id={`${groupId}-row-${r.id}`}
        popover={{ portal: true, placement: 'bottom-end', constrainSize: true }}
        button={
          <button
            type="button"
            className="ct-menu-btn"
            aria-label={`More for ${r.title}`}
            data-tour={first ? 'table-row-menu' : undefined}
          >
            <EllipsisHorizontalIcon aria-hidden />
          </button>
        }
        menu={
          <Menu aria-label={`More for ${r.title}`} style={{ minWidth: 200 }}>
            {items.map((it) => (
              <Fragment key={it.action}>
                {it.dividerBefore && <MenuDivider />}
                {it.action === 'view' && siteUrl && r.address ? (
                  <MenuItem
                    as="a"
                    href={liveHref(siteUrl, r.address)}
                    target="_blank"
                    rel="noopener"
                    icon={menuIcons.view}
                    text={it.label}
                  />
                ) : (
                  <MenuItem
                    icon={menuIcons[it.action]}
                    text={it.label}
                    tone={it.critical ? 'critical' : undefined}
                    onClick={() => void runOne(it.action, r)}
                  />
                )}
              </Fragment>
            ))}
          </Menu>
        }
      />
    );
  };

  // Columns present for this collection: title, status, date, extra, updated.
  const cols = [
    bulk ? '28px' : null,
    'minmax(0,1fr)',
    '116px',
    def.dateLabel ? (def.dateIsRange ? '230px' : def.showTime ? '190px' : '140px') : null,
    def.extraLabel ? 'minmax(0,170px)' : null,
    '120px',
    '40px',
  ].filter(Boolean);
  const extraAt = (bulk ? 1 : 0) + (def.dateLabel ? 3 : 2);
  const colsMid = cols.filter((_, i) => !(def.extraLabel && i === extraAt));
  const style = {
    '--ct-cols': (mode === 'wide' ? cols : colsMid).join(' '),
    '--ct-tint': t.tones.note.bg,
  } as React.CSSProperties;

  const sortButton = (key: SortKey, label: string) => {
    const active = sort.key === key;
    return (
      <button
        type="button"
        className="ct-sort"
        data-active={active}
        onClick={() => setSort((s) => nextSort(s, key))}
        title={active ? `Sorted ${sortWords(key, sort.dir)}. Click to flip.` : `Sort by ${label}`}
      >
        {label}
        {active && (sort.dir === 'asc' ? <ArrowUpIcon /> : <ArrowDownIcon />)}
      </button>
    );
  };
  const ariaSort = (key: SortKey) =>
    sort.key === key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none';

  const total = rows?.length ?? 0;
  const countText =
    rows && (tab !== 'all' || query) ? `${shown.length} of ${total}` : String(total);

  return (
    <KitScope>
      <style>{atScale(CSS) + (pictures ? ROW_PICTURE_CSS + PAGE_PICTURE_CSS : '')}</style>
      <div
        className="ct"
        data-mode={mode}
        // The marker src/sanity/interface/desk/focus.css.ts looks for: with a table open, the folder
        // list beside it hides on a wide screen.
        data-si-collection=""
        ref={wrap}
        onKeyDown={(e) => {
          // Esc clears the ticks (the confirm dialog handles its own Esc first).
          if (e.key === 'Escape' && picked.size > 0 && !asking && !busy) {
            e.stopPropagation();
            clearPicked();
          }
        }}
      >
        <div className="ct-head">
          <h1 className="ct-title">{def.title}</h1>
          {rows && (
            <span className="ct-count" aria-label={`${countText} ${def.noun}`}>
              {countText}
            </span>
          )}
          {def.readOnly ? null : (
            <span data-tour="table-new" style={{ display: 'inline-flex' }}>
              <KitAction strong onClick={onNew}>
                <AddIcon style={{ fontSize: 20, marginRight: 4 }} />
                {def.newLabel}
              </KitAction>
            </span>
          )}
        </div>
        {nav && <SectionNav nav={nav} label={def.title} />}

        {error && (
          <KitNotice tone="careful">
            The list could not load just now. Check your connection and open it again.
          </KitNotice>
        )}
        {!rows && !error && <KitLoading label={`Loading ${def.noun}...`} />}

        {rows && total === 0 && (
          <EmptyState
            type={def.type}
            title={emptyCopy(def, null).title}
            lead={def.readOnly ? '' : emptyCopy(def, null).lead}
            action={
              def.readOnly ? undefined : (
                <KitAction strong onClick={onNew}>
                  {`+ ${def.newLabel}`}
                </KitAction>
              )
            }
          />
        )}

        {rows && total > 0 && counts && (
          <>
            <div className="ct-bar">
              <div
                className="ct-tabs"
                role="tablist"
                aria-label={`Show ${def.noun}`}
                data-tour="table-tabs"
              >
                {tabs.map((x) => (
                  <button
                    key={x.key}
                    type="button"
                    role="tab"
                    className="ct-tab"
                    aria-selected={tab === x.key}
                    onClick={() => pickTab(x.key)}
                  >
                    {x.label}
                    <small>{counts[x.key]}</small>
                  </button>
                ))}
              </div>
              <div className={def.view ? 'ct-tools ct-tools--view' : 'ct-tools'}>
                {def.view && (
                  <div className="ct-tabs" role="group" aria-label="How to show the list">
                    {[false, true].map((on) => (
                      <button
                        key={String(on)}
                        type="button"
                        className="ct-tab"
                        aria-pressed={own === on}
                        onClick={() => {
                          setOwn(on);
                          clearPicked();
                        }}
                      >
                        {on ? def.view?.label : 'List'}
                      </button>
                    ))}
                  </div>
                )}
                <select
                  className="ct-select"
                  aria-label="Sort by"
                  value={`${sort.key}:${sort.dir}`}
                  onChange={(e) => {
                    const [key, dir] = e.target.value.split(':') as [SortKey, SortDir];
                    setSort({ key, dir });
                  }}
                >
                  {def.groq.rank && <option value="rank:asc">Your own order</option>}
                  <option value="title:asc">Title, A to Z</option>
                  <option value="title:desc">Title, Z to A</option>
                  {def.dateLabel && <option value="date:desc">{def.dateLabel}, newest</option>}
                  {def.dateLabel && <option value="date:asc">{def.dateLabel}, oldest</option>}
                  <option value="updated:desc">Updated, newest</option>
                  <option value="updated:asc">Updated, oldest</option>
                </select>
                <label className="ct-search" data-tour="table-search">
                  <SearchIcon aria-hidden />
                  <input
                    type="search"
                    placeholder={`Search ${def.noun}`}
                    aria-label={`Search ${def.noun} by title`}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
              </div>
            </div>

            {OwnView && shown.length > 0 ? (
              <OwnView rows={shown} renderLink={renderLink} />
            ) : (
              <div
                className="ct-table"
                role="table"
                aria-label={def.title}
                style={style}
                data-tour="table-rows"
              >
                <div className="ct-row ct-row--head" role="row">
                  {bulk && (
                    <div className="ct-cell ct-hcell" role="columnheader">
                      <label className="ct-check">
                        <input
                          ref={headRef}
                          type="checkbox"
                          checked={check === 'all'}
                          disabled={shown.length === 0}
                          aria-label={`Select all ${countNoun(shown.length, def.noun)} shown`}
                          onChange={() => setPicked((p) => toggleAll(shownIds, p))}
                        />
                      </label>
                    </div>
                  )}
                  <div
                    className="ct-cell ct-hcell"
                    role="columnheader"
                    aria-sort={ariaSort('title')}
                  >
                    {sortButton('title', 'Title')}
                  </div>
                  <div className="ct-cell ct-hcell" role="columnheader">
                    Status
                  </div>
                  {def.dateLabel && (
                    <div
                      className="ct-cell ct-hcell"
                      role="columnheader"
                      aria-sort={ariaSort('date')}
                    >
                      {sortButton('date', def.dateLabel)}
                    </div>
                  )}
                  {def.extraLabel && (
                    <div className="ct-cell ct-hcell ct-x" role="columnheader">
                      {def.extraLabel}
                    </div>
                  )}
                  <div
                    className="ct-cell ct-hcell"
                    role="columnheader"
                    aria-sort={ariaSort('updated')}
                  >
                    {sortButton('updated', 'Updated')}
                  </div>
                  <div className="ct-cell ct-hcell" role="columnheader">
                    <span className="ct-sr">Actions</span>
                  </div>
                </div>

                <div className="ct-body" role="rowgroup">
                  {shown.map((r, rowIndex) => (
                    <div
                      key={r.id}
                      className="ct-row"
                      data-row-id={r.id}
                      role="row"
                      data-open={openId === r.id}
                      data-picked={picked.has(r.id)}
                      data-bulk={bulk ? 'true' : undefined}
                      aria-current={openId === r.id ? 'true' : undefined}
                      aria-selected={bulk ? picked.has(r.id) : undefined}
                    >
                      {bulk && (
                        <div className="ct-cell ct-c-check" role="cell">
                          <label className="ct-check" data-tour="table-tick">
                            <input
                              type="checkbox"
                              checked={picked.has(r.id)}
                              aria-label={`Select ${r.title}`}
                              onChange={() => setPicked((p) => toggleId(p, r.id))}
                            />
                          </label>
                        </div>
                      )}
                      <div className="ct-cell ct-c-name" role="cell">
                        <div className="ct-name">
                          {pictures && (
                            <RowPicture
                              path={r.address && PICTURED.has(r.state) ? r.address : null}
                            />
                          )}
                          {def.hasThumb &&
                            (r.thumb ? (
                              <img className="ct-thumb" src={r.thumb} alt="" loading="lazy" />
                            ) : (
                              <span className="ct-thumb ct-thumb--none" aria-hidden />
                            ))}
                          <div className="ct-text">
                            {renderLink(r, <span data-morph="">{r.title}</span>, 'ct-link')}
                            {r.address && <span className="ct-addr">{r.address}</span>}
                          </div>
                        </div>
                      </div>
                      <div className="ct-cell ct-c-state" role="cell">
                        <StatusPill state={r.state} />
                      </div>
                      {def.dateLabel && (
                        <div className="ct-cell ct-c-date" role="cell">
                          {r.dateText}
                        </div>
                      )}
                      {def.extraLabel && (
                        <div className="ct-cell ct-c-x ct-x ct-muted ct-clip" role="cell">
                          {r.extra}
                        </div>
                      )}
                      <div className="ct-cell ct-c-upd ct-muted" role="cell">
                        {r.updatedText}
                      </div>
                      <div className="ct-cell ct-c-menu" role="cell">
                        {rowMenu(r, rowIndex === 0)}
                      </div>
                    </div>
                  ))}
                </div>

                {shown.length === 0 && (
                  <div className="ct-empty">
                    <span>
                      {query ? `No ${def.noun} match "${query}".` : emptyCopy(def, tab).title}
                    </span>
                    {query && (
                      <button type="button" onClick={() => setQuery('')}>
                        Clear the search
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {bulk && picked.size > 0 && (
              <div
                className="ct-bar-float"
                role="region"
                aria-label={`Actions for the selected ${def.noun}`}
              >
                <output aria-live="polite" id={groupId}>
                  {selectedText(picked.size)}
                </output>
                {choices.publish > 0 && (
                  <button
                    type="button"
                    className="ct-bar-go"
                    disabled={busy !== null}
                    onClick={() => void runPublish()}
                  >
                    {busy === 'publish'
                      ? 'Publishing...'
                      : choices.publish === picked.size
                        ? 'Publish'
                        : `Publish ${choices.publish}`}
                  </button>
                )}
                {choices.trash > 0 && (
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() =>
                      needsTrashConfirm(choices.trash) ? setAsking(true) : void runTrash()
                    }
                  >
                    {busy === 'trash' ? 'Moving...' : 'Move to Trash'}
                  </button>
                )}
                <button
                  type="button"
                  className="ct-bar-x"
                  disabled={busy !== null}
                  aria-label="Clear the selection"
                  title="Clear (Esc)"
                  onClick={clearPicked}
                >
                  <CloseIcon aria-hidden />
                </button>
              </div>
            )}
          </>
        )}
      </div>
      {asking && (
        <TrashConfirm
          text={trashConfirmText(choices.trash, def.noun)}
          yes={`Yes, move ${choices.trash} to Trash`}
          onYes={() => void runTrash()}
          onNo={() => setAsking(false)}
        />
      )}
    </KitScope>
  );
}
