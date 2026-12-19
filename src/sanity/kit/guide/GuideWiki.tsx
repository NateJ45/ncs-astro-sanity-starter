// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// The Site Guide as a wiki: contents, page, "On this page" (PORTS.md card 242)
// =============================================================================
// The layout follows the room it has (container queries in wikiCss.ts), not the window:
//   wide      the contents at the left, the page, "On this page" at the right;
//   medium    the contents at the left, with the open page's headings under its row;
//   narrow    the page alone, under a slim bar: back, Contents, Search.
// Contents and Search open as native dialogs, so focus, Escape and the page behind are the
// browser's to look after. "/" opens the search from anywhere on a guide.
// =============================================================================

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { ArrowLeftIcon } from '@sanity/icons/ArrowLeft';
import { CloseIcon } from '@sanity/icons/Close';
import { MenuIcon } from '@sanity/icons/Menu';
import { SearchIcon } from '@sanity/icons/Search';
import { GLOSSARY_SLUG } from '../../../lib/guide-glossary';
import { guideContents } from '../../../lib/guide-wiki';
import { guideSectionId } from '../../../lib/studio-kit';
import { findGuide } from '../../../lib/studio-look';
import { siteStorage } from '../shared';
import type { KitGuide } from '../types';
import { KitScope } from '../ui';
import { GlossaryPage } from './GlossaryPage';
import { GuideHome } from './GuideHome';
import { GuidePage } from './GuidePage';
import { GuideSearch } from './GuideSearch';
import { GuideTree, OnThisPage } from './GuideTree';
import { GuideLinks, type LinkMaker } from './links';
import { WIKI_CSS } from './wikiCss';

const TREE_KEY = 'ncs-guide-contents';

export interface GuideWikiProps {
  guides: KitGuide[];
  categories: readonly string[];
  start?: string[];
  helper: string;
  helperHref?: string;
  siteName: string;
  /** The open guide and the heading it was opened at. No slug: the first page. */
  slug?: string;
  section?: string;
  linkTo?: LinkMaker;
  onOpen?: (slug: string, section?: string) => void;
  /** Back to the first page. */
  home: { href: string; onClick: (event: MouseEvent) => void };
  /** Under the first page's search box: the tours. */
  extra?: ReactNode;
}

/** The heading being read: the last one to pass the top third of the page. */
function useReading(scroller: RefObject<HTMLElement | null>, guide?: KitGuide) {
  const [heading, setHeading] = useState<string>();
  useEffect(() => {
    const box = scroller.current;
    if (!box || !guide) {
      setHeading(undefined);
      return;
    }
    const items = guideContents(guide);
    const read = () => {
      const line = box.getBoundingClientRect().top + Math.min(160, box.clientHeight / 3);
      let now: string | undefined = items[0]?.text;
      for (const h of items) {
        const el = document.getElementById(guideSectionId(guide.slug, h.text));
        if (el && el.getBoundingClientRect().top <= line) now = h.text;
      }
      // The last part may be too short ever to reach the line.
      if (box.scrollTop > 0 && box.scrollTop + box.clientHeight >= box.scrollHeight - 4)
        now = items[items.length - 1]?.text;
      setHeading(now);
    };
    read();
    box.addEventListener('scroll', read, { passive: true });
    return () => box.removeEventListener('scroll', read);
  }, [guide, scroller]);
  return heading;
}

function Sheet({
  title,
  open,
  onClose,
  children,
}: {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (open && d && !d.open) {
      d.showModal();
      // showModal() picks the first control, which is Close. Searching starts in the box.
      d.querySelector<HTMLInputElement>('input')?.focus();
    }
    if (!open && d?.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="wk-sheet"
      aria-label={title}
      onClose={onClose}
      // A press on the dialog itself is a press on its backdrop.
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {open && (
        <div className="wk-sheet__in">
          <div className="wk-sheet__head">
            <h2>{title}</h2>
            <button type="button" aria-label="Close" onClick={onClose}>
              <CloseIcon />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

const typing = (el: EventTarget | null) =>
  el instanceof HTMLElement &&
  (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

export function GuideWiki(props: GuideWikiProps) {
  const { guides, categories, start, helper, helperHref, siteName, section } = props;
  const { slug, linkTo, onOpen, home, extra } = props;
  const glossary = slug === GLOSSARY_SLUG;
  const guide = slug && !glossary ? findGuide(guides, slug) : undefined;
  const reading = glossary || Boolean(guide);
  const printWords = glossary ? 'Print the glossary' : 'Print this guide';
  const main = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [sheet, setSheet] = useState<'contents' | 'search' | null>(null);
  const [tree, setTree] = useState(() => {
    try {
      return siteStorage()?.getItem(TREE_KEY) !== 'hidden';
    } catch {
      return true;
    }
  });
  const heading = useReading(main, guide);
  const close = useCallback(() => setSheet(null), []);

  const showTree = (on: boolean) => {
    setTree(on);
    try {
      siteStorage()?.setItem(TREE_KEY, on ? 'shown' : 'hidden');
    } catch {
      /* storage blocked: it just is not remembered */
    }
  };

  // Another page starts at its top, with focus on its title so a screen reader reads on from
  // there. Not on the first draw: opening the tool should not pull focus out of the menu.
  const before = useRef(slug);
  useEffect(() => {
    if (before.current === slug) return;
    before.current = slug;
    setSheet(null);
    setQuery('');
    if (section) return; // the heading looks after itself
    main.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    const title = main.current?.querySelector<HTMLElement>('h1');
    title?.setAttribute('tabindex', '-1');
    title?.focus({ preventScroll: true });
  }, [slug, section]);

  useEffect(() => {
    if (!reading) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      if (document.querySelector('dialog[open],[role="dialog"]')) return;
      e.preventDefault();
      setSheet('search');
    };
    // Paper cannot open a fold-out, so print them all open and put them back after.
    let shut: HTMLDetailsElement[] = [];
    const onPrint = () => {
      shut = [...(main.current?.querySelectorAll<HTMLDetailsElement>('details:not([open])') ?? [])];
      for (const d of shut) d.open = true;
    };
    const onPrinted = () => {
      for (const d of shut) d.open = false;
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('beforeprint', onPrint);
    window.addEventListener('afterprint', onPrinted);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('beforeprint', onPrint);
      window.removeEventListener('afterprint', onPrinted);
    };
  }, [reading]);

  const jump = (text: string) => {
    setSheet(null);
    if (!guide) return;
    // After the sheet has closed and given focus back.
    window.setTimeout(() => {
      const h = document.getElementById(guideSectionId(guide.slug, text));
      h?.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior });
      h?.focus({ preventScroll: true });
    }, 0);
  };

  const contents = (
    <GuideTree
      guides={guides}
      categories={categories}
      current={guide}
      inGlossary={glossary}
      heading={heading}
      onJump={jump}
    />
  );

  return (
    <KitScope className="ui-wk wk-root">
      <style>{WIKI_CSS}</style>
      <GuideLinks.Provider value={{ linkTo, onOpen, wiki: true }}>
        {!reading ? (
          <div className="wk-main" ref={main}>
            <GuideHome
              guides={guides}
              categories={categories}
              start={start}
              helper={helper}
              helperHref={helperHref}
              query={query}
              onQuery={setQuery}
              extra={extra}
              missing={Boolean(slug)}
            />
          </div>
        ) : (
          <>
            <div className="wk-bar" data-kit-noprint="">
              <a {...home}>
                <ArrowLeftIcon />
                All guides
              </a>
              <button type="button" onClick={() => setSheet('contents')}>
                <MenuIcon />
                Contents
              </button>
              <button
                type="button"
                className="wk-bar__icon"
                aria-label="Search the guides"
                onClick={() => setSheet('search')}
              >
                <SearchIcon />
              </button>
            </div>
            <div className="wk-frame" data-tree={tree ? '' : undefined}>
              {tree && (
                <div className="wk-left" data-kit-noprint="">
                  <div className="wk-left__head">
                    <a {...home}>
                      <ArrowLeftIcon />
                      All guides
                    </a>
                    <button type="button" className="wk-link" onClick={() => showTree(false)}>
                      Hide
                    </button>
                  </div>
                  <button type="button" className="wk-find" onClick={() => setSheet('search')}>
                    <SearchIcon />
                    <span>Search the guides</span>
                    <kbd>/</kbd>
                  </button>
                  {contents}
                </div>
              )}
              <div className="wk-main" ref={main}>
                <div className="wk-cols">
                  <div className="wk-page">
                    <div className="wk-tools" data-kit-noprint="">
                      {!tree && (
                        <button type="button" className="wk-link" onClick={() => showTree(true)}>
                          Show contents
                        </button>
                      )}
                      <button type="button" className="wk-link" onClick={() => window.print()}>
                        {printWords}
                      </button>
                    </div>
                    <div data-kit-print="">
                      {guide ? (
                        <GuidePage
                          key={guide.slug}
                          guide={guide}
                          guides={guides}
                          categories={categories}
                          helper={helper}
                          helperHref={helperHref}
                          siteName={siteName}
                          linkTo={linkTo}
                          onOpen={onOpen}
                          section={section}
                        />
                      ) : (
                        <GlossaryPage
                          guides={guides}
                          helper={helper}
                          helperHref={helperHref}
                          siteName={siteName}
                          section={section}
                        />
                      )}
                    </div>
                  </div>
                  <div className="wk-right" data-kit-noprint="">
                    {guide && <OnThisPage guide={guide} heading={heading} onJump={jump} />}
                  </div>
                </div>
              </div>
            </div>
            <Sheet title="Contents" open={sheet === 'contents'} onClose={close}>
              {contents}
              <button
                type="button"
                className="wk-link wk-sheet__print"
                onClick={() => {
                  close();
                  window.setTimeout(() => window.print(), 50);
                }}
              >
                {printWords}
              </button>
            </Sheet>
            <Sheet title="Search the guides" open={sheet === 'search'} onClose={close}>
              <GuideSearch
                guides={guides}
                helper={helper}
                query={query}
                onQuery={setQuery}
                onPick={close}
                autoFocus
              />
            </Sheet>
          </>
        )}
      </GuideLinks.Provider>
    </KitScope>
  );
}
