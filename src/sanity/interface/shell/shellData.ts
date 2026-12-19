// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// What the sidebar and top bar know
// =============================================================================
// Small live reads for the frame in Shell.tsx, each cheap and each quiet
// when it fails (the frame then just shows less, never an error):
//
//   - useDraftCount:   changes saved but not published yet (the Content badge).
//   - useNewMessages:  form messages still marked New (the Messages badge). Asked
//                      only when this person has the Messages tool.
//   - useRecentDocs:   the last few documents anyone changed, for "Recently edited".
//   - useDocTitle:     the name of the document open in Content (the top bar).
//
// Each refreshes once a minute, when the tab regains focus and soon after a
// Publish, like the kit's own "Website up to date" line.
// =============================================================================

import { useCallback, useEffect, useState } from 'react';
import { useClient, useSchema } from 'sanity';
import { API_VERSION, PUBLISHED_EVENT } from '../../kit/shared';
import { KIT_BOOKKEEPING_TYPES } from '../../../lib/studio-kit';
import { isRecentWorthy } from '../../../lib/studio-needs';
import { ui } from '../../../lib/studio-interface';
import { studioApi } from '../../workflow/studioApi';

/** Real content only: no Sanity system records, release versions or kit bookkeeping. */
/** Read inside a function: the site's hidden types are known once its config is set. */
export const contentDocs = () =>
  `!(_type match "sanity.*") && !(_type match "system.*") && !(_type match "media.*") && !(_id in path("versions.**")) && !(_id match "_.**") && !(_type in ${JSON.stringify(
    [...KIT_BOOKKEEPING_TYPES, 'previewShare', ...(ui().content?.hiddenTypes ?? [])],
  )})`;

/** The name a document goes by, whichever field its type uses. */
const NAME = `coalesce(title, name, heading, question, eventName, label, internalTitle)`;
export function nameOf(): string {
  const own = Object.entries(ui().content?.names ?? {});
  if (!own.length) return NAME;
  return `select(${own.map(([t, groq]) => `_type == ${JSON.stringify(t)} => ${groq}`).join(', ')}, ${nameOf()})`;
}

/** Types the kit's config keeps out of every "recently edited" list (set by ../index.ts). */
let notRecent: string[] = [];
export function keepOutOfRecent(types: string[]): void {
  notRecent = types;
}

/** Fired (debounced) whenever any document changes, from one shared Sanity listener. */
const CHANGE_EVENT = 'si-shell-change';
let listening = 0;
let stopListening: (() => void) | null = null;

/**
 * One live subscription for the whole frame: Sanity pushes every save and publish, and
 * the counts and lists update within a couple of seconds instead of waiting a minute.
 */
function useChangeFeed() {
  const client = useClient({ apiVersion: API_VERSION });
  useEffect(() => {
    listening += 1;
    if (!stopListening) {
      let soon: number | undefined;
      const sub = client
        .listen(`*[${contentDocs()}]`, {}, { includeResult: false, visibility: 'query' })
        .subscribe({
          next: () => {
            window.clearTimeout(soon);
            soon = window.setTimeout(() => window.dispatchEvent(new Event(CHANGE_EVENT)), 1200);
          },
          error: () => undefined,
        });
      stopListening = () => {
        window.clearTimeout(soon);
        sub.unsubscribe();
      };
    }
    return () => {
      listening -= 1;
      if (listening === 0 && stopListening) {
        stopListening();
        stopListening = null;
      }
    };
  }, [client]);
}

/**
 * Runs `load` now, on every change Sanity reports (live), on focus, a few seconds after a
 * Publish, and every five minutes as a fallback.
 */
function useRefresh(load: () => void, enabled = true) {
  useChangeFeed();
  useEffect(() => {
    if (!enabled) return;
    let soon: number | undefined;
    const afterPublish = () => {
      window.clearTimeout(soon);
      soon = window.setTimeout(load, 4000);
    };
    load();
    const timer = window.setInterval(load, 300_000);
    window.addEventListener('focus', load);
    window.addEventListener(CHANGE_EVENT, load);
    window.addEventListener(PUBLISHED_EVENT, afterPublish);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(soon);
      window.removeEventListener('focus', load);
      window.removeEventListener(CHANGE_EVENT, load);
      window.removeEventListener(PUBLISHED_EVENT, afterPublish);
    };
  }, [load, enabled]);
}

/** Changes saved but not published yet. Null until read (or when the read fails). */
export function useDraftCount(): number | null {
  const client = useClient({ apiVersion: API_VERSION });
  const [count, setCount] = useState<number | null>(null);
  const load = useCallback(() => {
    client
      .fetch<number>(`count(*[_id in path("drafts.**") && ${contentDocs()}])`)
      .then((n) => setCount(typeof n === 'number' ? n : null))
      .catch(() => setCount(null));
  }, [client]);
  useRefresh(load);
  return count;
}

/** Form messages still marked New. Null when the inbox is off or cannot be read. */
export function useNewMessages(enabled: boolean): number | null {
  const client = useClient({ apiVersion: API_VERSION });
  const [count, setCount] = useState<number | null>(null);
  const load = useCallback(() => {
    void studioApi<{ messages?: { status?: string }[] }>(client, '/api/studio/messages/').then(
      (r) =>
        setCount(
          r.body.ok && Array.isArray(r.body.messages)
            ? r.body.messages.filter((m) => m.status === 'new').length
            : null,
        ),
    );
  }, [client]);
  useRefresh(load, enabled);
  return enabled ? count : null;
}

export interface RecentDoc {
  id: string;
  type: string;
  name: string;
  updatedAt: string;
  /** True when the newest copy is a draft (saved, not published). */
  draft: boolean;
  /** True when a published copy exists (Home's pill: Changes rather than Draft). */
  published: boolean;
}

/** The last `limit` documents changed, newest first, one row per document. */
export function useRecentDocs(limit = 4): RecentDoc[] {
  return useRecentDocsState(limit) ?? [];
}

/** The same list, but null until the first read lands (Home draws a skeleton meanwhile). */
export function useRecentDocsState(limit = 4): RecentDoc[] | null {
  const client = useClient({ apiVersion: API_VERSION });
  const schema = useSchema();
  const [rows, setRows] = useState<RecentDoc[] | null>(null);
  const load = useCallback(() => {
    client
      .fetch<
        {
          _id: string;
          _type: string;
          _updatedAt: string;
          name?: string | null;
          published?: boolean;
        }[]
      >(
        `*[${contentDocs()} && !(_type in $notRecent)] | order(_updatedAt desc)[0...${limit * 3}]{_id, _type, _updatedAt, "name": ${nameOf()}, "published": !(_id in path("drafts.**")) || defined(*[_id == string::split(^._id, "drafts.")[1]][0]._id)}`,
        { notRecent },
      )
      .then((docs) => {
        const seen = new Set<string>();
        const out: RecentDoc[] = [];
        for (const d of docs ?? []) {
          const id = d._id.replace(/^drafts\./, '');
          if (seen.has(id) || !isRecentWorthy(d._type)) continue;
          seen.add(id);
          const typeTitle = schema.get(d._type)?.title ?? 'Untitled';
          out.push({
            id,
            type: d._type,
            // A singleton (id = type, like siteSettings) goes by its type's name, not its title.
            name:
              id !== d._type && typeof d.name === 'string' && d.name.trim()
                ? d.name.trim()
                : typeTitle,
            updatedAt: d._updatedAt,
            draft: d._id.startsWith('drafts.'),
            published: d.published !== false,
          });
          if (out.length >= limit) break;
        }
        setRows(out);
      })
      .catch(() => setRows([]));
  }, [client, schema]);
  useRefresh(load);
  return rows;
}

/** The name of document `id` (draft first). Null while unknown or when there is no id. */
export function useDocTitle(id: string | undefined): string | null {
  const client = useClient({ apiVersion: API_VERSION });
  const schema = useSchema();
  const [title, setTitle] = useState<string | null>(null);
  useEffect(() => {
    if (!id) {
      setTitle(null);
      return;
    }
    let live = true;
    const params = { id, draft: `drafts.${id}` };
    const load = () =>
      client
        .fetch<{ _type: string; name?: string | null } | null>(
          `coalesce(*[_id == $draft][0], *[_id == $id][0]){_type, "name": ${nameOf()}}`,
          params,
        )
        .then((d) => {
          if (!live) return;
          if (!d) return setTitle(null);
          const name = typeof d.name === 'string' ? d.name.trim() : '';
          setTitle(name || schema.get(d._type)?.title || null);
        })
        .catch(() => live && setTitle(null));
    void load();
    // Keep the title in step while the document is open. A brand-new post has no title when
    // the bar first asks (it does not exist yet), so without this the bar said "Untitled" for as
    // long as it stayed open, and a renamed page kept its old name. One reread after typing
    // settles, never per keystroke.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sub = client
      .listen('*[_id in [$id, $draft]]', params, {
        events: ['mutation'],
        includeResult: false,
        visibility: 'query',
      })
      .subscribe({
        next: () => {
          clearTimeout(timer);
          timer = setTimeout(() => void load(), 600);
        },
        error: () => undefined,
      });
    return () => {
      live = false;
      clearTimeout(timer);
      sub.unsubscribe();
    };
  }, [client, schema, id]);
  return title;
}

/** Published items and waiting drafts per Content list, keyed by pane id. */
export type ContentCounts = Record<string, { total: number; drafts: number }>;

/** Counts for the Content lists that hold one kind of document (type names from structure.ts). */
export function useContentCounts(types: Record<string, string>): ContentCounts | null {
  const client = useClient({ apiVersion: API_VERSION });
  const [counts, setCounts] = useState<ContentCounts | null>(null);
  const key = JSON.stringify(types);
  const load = useCallback(() => {
    const parts = Object.entries(JSON.parse(key) as Record<string, string>).map(
      ([pane, type]) =>
        `"${pane}": {"total": count(*[_type == "${type}" && !(_id in path("drafts.**")) && !(_id in path("versions.**"))]), "drafts": count(*[_type == "${type}" && _id in path("drafts.**")])}`,
    );
    client
      .fetch<ContentCounts>(`{${parts.join(', ')}}`)
      .then((c) => setCounts(c ?? null))
      .catch(() => setCounts(null));
  }, [client, key]);
  useRefresh(load);
  return counts;
}
