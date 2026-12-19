// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// AddSectionDialog - "Add a section", the one place a section is chosen
// =============================================================================
// Opened by PageBuilderInput from the "Add a section" button under the
// list and from every "+ Add a section here" line between the rows.
//
//   - Categories down the left: Suggested for this page, Saved sections, then
//     the insert menu's groups (Basics, Media and the rest,
//     from SECTION_INSERT_MENU in sections.ts), then anything not in a group.
//   - Real pictures in two or three columns, each with a plain name and a
//     one-line "use it for" (SECTION_CATALOG in src/lib/section-picker.ts).
//   - Search in plain words with synonyms, across every category at once.
//   - Saved sections in their own category, with a strip of the pictures of
//     the sections they hold: "Add a copy", or "Add synced" once published.
//   - Keyboard: type to search, Enter in the search box adds the top result,
//     arrows move between cards, Enter on a card adds it, Esc closes.
//   - On a phone it is a full-screen sheet with one column and the categories in
//     a dropdown.
//
// This file only draws; choosing where the section lands and building it is
// PageBuilderInput's job (it calls Sanity's own insert, so new sections get the
// same starting content and keys as Sanity's menu gave them).
// =============================================================================

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { Dialog } from '@sanity/ui';
import { SearchIcon } from '@sanity/icons/Search';
import {
  describeSection,
  searchSections,
  type SearchEntry,
  type Suggestion,
} from '../../../lib/section-picker';
import {
  patternsFrom,
  typesNotAllowed,
  type Pattern,
  type PatternDoc,
} from '../../../lib/authoring';
import { KitScope } from '../../kit/ui';
import { useWideDialog } from '../sectionEditor/useWideDialog';
import { SectionThumb } from './SectionListItem';
import { NARROW, useSectionPickerStyles } from './picker.css';

export interface PickerType {
  name: string;
  title?: string;
  icon?: ReactNode;
}

export interface PickerGroup {
  name: string;
  title: string;
  of: string[];
}

export interface AddSectionDialogProps {
  /** The section types this list can hold (synced sections are offered through Saved sections). */
  types: PickerType[];
  /** The insert menu's groups, in order. */
  groups: PickerGroup[];
  /** What fits this page (suggestSections). */
  suggestions: Suggestion[];
  /** Where the section will go, in words (slotLabel). */
  where: string;
  /** Every type name the list accepts, for the saved sections' fit check. */
  allowed: string[];
  /** The list can hold a synced section. */
  acceptsSynced: boolean;
  /** How many more sections the list can take. Default: any number. */
  room?: number;
  /** A saved section being edited is not offered inside itself. */
  excludePresetId?: string;
  /** Reads the saved sections (PageBuilderInput passes the Studio's client). */
  loadSaved: () => Promise<PatternDoc[]>;
  onAddType: (type: string) => void;
  onAddCopy: (pattern: Pattern) => void;
  onAddSynced: (pattern: Pattern) => void;
  onClose: () => void;
}

type Entry = SearchEntry & { icon?: ReactNode; why?: string };

const SUGGESTED = 'suggested';
const SAVED = 'saved';
const MORE = 'more';

function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.(NARROW).matches === true,
  );
  useEffect(() => {
    const mq = window.matchMedia?.(NARROW);
    if (!mq) return;
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return narrow;
}

export function AddSectionDialog(props: AddSectionDialogProps) {
  const { types, groups, suggestions, where, allowed, acceptsSynced, excludePresetId, loadSaved } =
    props;
  const { room = Infinity } = props;
  useSectionPickerStyles();
  const narrow = useNarrow();
  const searchRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLElement>(null);
  useWideDialog(bodyRef);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [patterns, setPatterns] = useState<Pattern[] | null>(null);
  const [failed, setFailed] = useState(false);

  // Saved sections load once, when the dialog opens.
  useEffect(() => {
    let live = true;
    loadSaved()
      .then((docs) => live && setPatterns(patternsFrom(docs ?? [])))
      .catch((err) => {
        console.error('[add a section] could not load saved sections', err);
        if (live) {
          setFailed(true);
          setPatterns([]);
        }
      });
    return () => {
      live = false;
    };
    // Once per opening: the dialog is mounted fresh each time it opens.
  }, []);

  const saved = useMemo(
    () =>
      (patterns ?? []).filter(
        (p) =>
          !excludePresetId ||
          p.id.replace(/^drafts\./, '') !== excludePresetId.replace(/^drafts\./, ''),
      ),
    [patterns, excludePresetId],
  );

  // Every type with its words, and the title of the group it sits in.
  const entries = useMemo<Entry[]>(() => {
    const groupOf = new Map<string, string>();
    for (const g of groups) for (const t of g.of) if (!groupOf.has(t)) groupOf.set(t, g.title);
    return types.map((t) => {
      const info = describeSection(t.name, t.title);
      return { type: t.name, ...info, icon: t.icon, group: groupOf.get(t.name) };
    });
  }, [types, groups]);
  const byType = useMemo(() => new Map(entries.map((e) => [e.type, e])), [entries]);

  // The categories down the left, each with its cards.
  const categories = useMemo(() => {
    const out: { id: string; title: string; entries: Entry[] }[] = [];
    const sugg: Entry[] = suggestions.flatMap((s) => {
      const e = byType.get(s.type);
      return e ? [{ ...e, why: s.why }] : [];
    });
    if (sugg.length) out.push({ id: SUGGESTED, title: 'Suggested for this page', entries: sugg });
    out.push({ id: SAVED, title: 'Saved sections', entries: [] });
    const placed = new Set<string>();
    for (const g of groups) {
      if (g.name === 'saved') continue; // offered as Saved sections above
      const list = g.of
        .map((t) => byType.get(t))
        .filter((e): e is Entry => !!e && !placed.has(e.type));
      list.forEach((e) => placed.add(e.type));
      if (list.length) out.push({ id: g.name, title: g.title, entries: list });
    }
    const rest = entries.filter((e) => !placed.has(e.type));
    if (rest.length) out.push({ id: MORE, title: 'Everything else', entries: rest });
    return out;
  }, [suggestions, byType, groups, entries]);

  const [category, setCategory] = useState(
    // The first with something in it: a page with nothing to suggest would open on an empty Saved tab.
    () => (categories.find((c) => c.entries.length) ?? categories[0])?.id ?? SAVED,
  );
  const current = categories.find((c) => c.id === category) ?? categories[0];

  const results = useMemo(
    () => (query.trim() ? searchSections(query, entries) : []),
    [query, entries],
  );
  const savedResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return saved.filter((p) =>
      [p.title, p.note ?? '', ...p.types.map((t) => describeSection(t).name)]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [query, saved]);

  // Desktop: the search box takes the focus, so typing searches at once. A phone
  // would pop its keyboard over the pictures, so it does not.
  useEffect(() => {
    if (!narrow) searchRef.current?.focus();
  }, [narrow]);

  const pick = (e: Entry) => props.onAddType(e.type);

  // Arrow keys move between the cards: across a row, and down or up a column.
  const onGridKeys = useCallback((event: KeyboardEvent<HTMLDivElement>) => {
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
    if (!keys.includes(event.key)) return;
    const root = scrollRef.current;
    const cards = root ? [...root.querySelectorAll<HTMLElement>('[data-pick]')] : [];
    const at = cards.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    const top = cards[at].offsetTop;
    const columns = Math.max(1, cards.filter((c) => c.offsetTop === cards[0].offsetTop).length);
    let next = at;
    if (event.key === 'ArrowRight') next = at + 1;
    if (event.key === 'ArrowLeft') next = at - 1;
    if (event.key === 'ArrowDown') next = at + columns;
    if (event.key === 'ArrowUp') next = at - columns;
    event.preventDefault();
    if (next < 0 && event.key === 'ArrowUp' && top === cards[0].offsetTop) {
      searchRef.current?.focus();
      return;
    }
    cards[Math.max(0, Math.min(next, cards.length - 1))]?.focus();
  }, []);

  // The best match for what is typed: a section type, else a saved section that fits (as a copy).
  const addTopResult = (): boolean => {
    if (!query.trim()) return false;
    if (results[0]) {
      pick(results[0] as Entry);
      return true;
    }
    const p = savedResults.find(
      (s) =>
        s.sections.length > 0 && s.sections.length <= room && !typesNotAllowed(s, allowed).length,
    );
    if (p) {
      props.onAddCopy(p);
      return true;
    }
    return false;
  };

  const firstCard = () => scrollRef.current?.querySelector<HTMLElement>('[data-pick]')?.focus();

  const typeCard = (e: Entry) => (
    <button key={e.type} type="button" className="asp__card" data-pick onClick={() => pick(e)}>
      <span className="asp__pic">
        <SectionThumb type={e.type} icon={e.icon} className="asp__pic-inner" />
        {e.why && <span className="asp__why">{e.why}</span>}
      </span>
      <span className="asp__text">
        <span className="asp__name">{e.name}</span>
        {e.useFor && <span className="asp__use">{e.useFor}</span>}
      </span>
    </button>
  );

  const savedCard = (p: Pattern) => {
    const missing = typesNotAllowed(p, allowed);
    const empty = p.sections.length === 0;
    // Synced, it is one section, however many it holds.
    const tooMany = p.sections.length > room;
    const blocked = missing.length > 0 || empty || (tooMany && !acceptsSynced);
    const names = p.types.map((t) => describeSection(t).name);
    return (
      <div key={p.id} className="asp__saved" data-blocked={blocked}>
        <span className="asp__pic">
          <span className="asp__strip">
            {p.sections[0] && (
              <SectionThumb type={String(p.sections[0]._type ?? '')} className="asp__strip-pic" />
            )}
            {p.sections.length > 1 && (
              <span className="asp__more">+{p.sections.length - 1} more</span>
            )}
          </span>
        </span>
        <span className="asp__text">
          <span className="asp__name">{p.title}</span>
          <span className="asp__use">
            {empty
              ? 'This saved section is empty.'
              : `${p.sections.length === 1 ? '1 section' : `${p.sections.length} sections`}: ${names.join(', ')}`}
          </span>
          {p.note && <span className="asp__use">{p.note}</span>}
        </span>
        {missing.length > 0 && (
          <p className="asp__note">
            This page cannot hold {missing.map((t) => describeSection(t).name).join(', ')}, so this
            one cannot go here.
          </p>
        )}
        {tooMany && missing.length === 0 && (
          <p className="asp__note">
            There is room for {room} more here, so a copy of these {p.sections.length} will not fit.
          </p>
        )}
        {!blocked && (
          <div className="asp__actions">
            <button
              type="button"
              className="asp__btn"
              data-pick
              disabled={tooMany}
              onClick={() => props.onAddCopy(p)}
            >
              Add a copy
            </button>
            {acceptsSynced && (
              <button
                type="button"
                className="asp__btn asp__btn--ghost"
                disabled={!p.published}
                title={
                  p.published
                    ? 'Stays the same as the saved section, on every page.'
                    : 'Publish the saved section first, then it can be synced.'
                }
                onClick={() => props.onAddSynced(p)}
              >
                Add synced
              </button>
            )}
          </div>
        )}
        {!blocked && acceptsSynced && !p.published && (
          <p className="asp__note">Publish this saved section to add it synced.</p>
        )}
      </div>
    );
  };

  const savedBody = (
    <>
      <h2 className="asp__heading">Saved sections</h2>
      <p className="asp__lead">
        Sections kept for reuse. A copy is yours to change on this page. A synced one stays the same
        everywhere: edit the saved section and every page using it changes.
      </p>
      {patterns === null && <p className="asp__empty">Loading your saved sections...</p>}
      {failed && (
        <p className="asp__empty">Your saved sections could not be loaded. Please try again.</p>
      )}
      {patterns !== null && !failed && saved.length === 0 && (
        <p className="asp__empty">
          None yet. Open a page and choose <strong>Save a section as preset...</strong> in its
          publish menu, or make one under Pages, then Saved sections.
        </p>
      )}
      {saved.length > 0 && <div className="asp__grid">{saved.map(savedCard)}</div>}
    </>
  );

  const searching = query.trim().length > 0;
  const body = searching ? (
    <>
      <h2 className="asp__heading">Results for “{query.trim()}”</h2>
      {results.length === 0 && savedResults.length === 0 ? (
        <p className="asp__empty">
          Nothing matches that. Try a plainer word, like <strong>photo</strong>,{' '}
          <strong>times</strong> or <strong>map</strong>, or pick a category.
        </p>
      ) : (
        <p className="asp__lead">
          {results.length + savedResults.length === 1
            ? '1 match.'
            : `${results.length + savedResults.length} matches, best first.`}
        </p>
      )}
      {results.length > 0 && <div className="asp__grid">{results.map(typeCard)}</div>}
      {savedResults.length > 0 && (
        <div className="asp__group">
          <h2 className="asp__heading">Saved sections</h2>
          <div className="asp__grid">{savedResults.map(savedCard)}</div>
        </div>
      )}
    </>
  ) : current?.id === SAVED ? (
    savedBody
  ) : current ? (
    <>
      <h2 className="asp__heading">{current.title}</h2>
      {current.id === SUGGESTED && (
        <p className="asp__lead">
          Picked for this page, from what it is for and what it has so far.
        </p>
      )}
      <div className="asp__grid">{current.entries.map(typeCard)}</div>
    </>
  ) : null;

  const choose = (id: string) => {
    setQuery('');
    setCategory(id);
    scrollRef.current?.scrollTo({ top: 0 });
  };

  return (
    <Dialog
      id="add-a-section"
      data-asp-dialog=""
      header="Add a section"
      width="auto"
      padding={0}
      onClose={props.onClose}
      onClickOutside={props.onClose}
      __unstable_autoFocus={false}
    >
      <KitScope className="asp">
        <nav ref={bodyRef} className="asp__side" aria-label="Kinds of section">
          {categories.map((c, i) => (
            <div key={c.id}>
              {i === 1 && <h3>Your own</h3>}
              {categories[i - 1]?.id === SAVED && <h3>Kinds of section</h3>}
              <button
                type="button"
                className="asp__cat"
                aria-current={!searching && current?.id === c.id}
                onClick={() => choose(c.id)}
              >
                <span>{c.title}</span>
                {c.id !== SAVED ? (
                  <span className="asp__count">{c.entries.length}</span>
                ) : (
                  patterns !== null && <span className="asp__count">{saved.length}</span>
                )}
              </button>
            </div>
          ))}
        </nav>
        <div className="asp__main">
          <div className="asp__bar">
            <label className="asp__search">
              <SearchIcon aria-hidden />
              <input
                ref={searchRef}
                type="search"
                value={query}
                placeholder="Search: photos, hours, map, form..."
                aria-label="Search for a section"
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    firstCard();
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    // Enter adds the top result when there is one; with nothing
                    // typed it just moves into the pictures.
                    if (!addTopResult()) firstCard();
                  }
                }}
              />
            </label>
            <select
              className="asp__select"
              aria-label="Kind of section"
              value={searching ? '' : (current?.id ?? '')}
              onChange={(e) => choose(e.target.value)}
            >
              {searching && <option value="">Search results</option>}
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <p className="asp__where">{where}</p>
          </div>
          <div className="asp__scroll" ref={scrollRef} onKeyDown={onGridKeys}>
            {body}
          </div>
        </div>
      </KitScope>
    </Dialog>
  );
}
