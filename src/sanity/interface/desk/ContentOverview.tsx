// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Content's front page: every main list as a card with its count
// =============================================================================
// Where "Content" lands on a wide screen (deskFocus.tsx moves bare Content here), and the
// first row of the Content list on a phone. The cards are the side menu's lists (or the
// types in content.overview in the site's config), each with how many are on the website
// and how many wait to publish, a line on what it is for and a New button. Under them,
// quiet links to everything else in the desk. The words come from the schema and
// content.collections. Docs: docs/agent/studio-interface.md.
// =============================================================================
import type { ComponentType, MouseEvent } from 'react';
import { useSchema } from 'sanity';
import { useRouter } from 'sanity/router';
import { AddIcon } from '@sanity/icons/Add';
import { ArrowRightIcon } from '@sanity/icons/ArrowRight';
import { KitScope } from '../../kit/ui';
import { useStudioLink } from '../../kit/shared';
import { useContentCounts } from '../shell/shellData';
import { deskPaneIcon } from '../shell/deskIcons';
import { ui } from '../../../lib/studio-interface';
import { flatItems, getDeskModel, shortTitle, type DeskModel } from '../../../lib/studio-desk-nav';
import { contentPlaces, type Place } from '../../../lib/studio-places';
import { collectionFor } from '../collections/defs';
import { atScale } from '../ui/vars';

/** More single documents than this in a folder read better behind one link. */
const MANY = 10;

type Link = { open: string; title: string; type?: string };

/** The cards, then everything else in the desk as plain links. */
function arrange(model: DeskModel): { cards: Place[]; more: Link[] } {
  const places = contentPlaces(model, ui().menu?.listItems);
  const flat = flatItems(model);
  // A folder with a long run of single documents (the how-to guides) is one link, not thirty.
  const root = (i: (typeof flat)[number]) => (i.path.length > 1 ? i.path[0] : undefined);
  const long = (id: string) =>
    flat.filter((i) => root(i) === id && i.kind !== 'list').length > MANY;
  const hidden = ui().content?.hiddenTypes ?? [];
  const all: Link[] = flat.flatMap((i) => {
    if (i.type && hidden.includes(i.type)) return [];
    const top = root(i);
    if (top && i.kind !== 'list' && long(top)) {
      const folder = model.items.find((x) => x.id === top);
      const first = flat.find((x) => root(x) === top && x.kind !== 'list');
      return first === i && folder ? [{ open: top, title: shortTitle(folder.title) }] : [];
    }
    return [{ open: i.path.join(';'), title: shortTitle(i.title), type: i.type }];
  });
  const own = ui().content?.overview;
  const cards = own
    ? own.flatMap((type) => {
        const hit = all.find((l) => l.type === type);
        return hit ? [{ pane: hit.open, open: hit.open, title: hit.title, type }] : [];
      })
    : places.filter((p) => p.type && !hidden.includes(p.type));
  const shown = new Set(cards.map((c) => c.open));
  const folders = new Set(flatItems(model).flatMap((i) => (i.folder ? [i.folder.id] : [])));
  return {
    cards,
    more: all.filter((l) => !shown.has(l.open) && (!folders.has(l.open) || long(l.open))),
  };
}

const CSS = `
.co{box-sizing:border-box;max-width:1500px;margin:0 auto;padding:clamp(14px,2.2vw,28px);display:grid;gap:22px;font-family:var(--ui-body);color:var(--ui-ink)}
.co-head{display:grid;gap:4px}
.co-title{margin:0;font-family:var(--ui-display);font-weight:var(--ui-display-weight);font-size:clamp(26px,2vw + 14px,36px);line-height:1.1;color:var(--ui-heading)}
.co-lead{margin:0;font-size:16px;line-height:1.5;color:var(--ui-muted)}
.co-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr));gap:14px;margin:0;padding:0;list-style:none}
.co-card{position:relative;box-sizing:border-box;min-height:100%;display:grid;grid-template-rows:auto auto 1fr auto;gap:8px;padding:16px 16px 14px;border:1px solid var(--ui-rule);border-radius:var(--ui-radius);background:var(--ui-surface);transition:border-color .15s ease,box-shadow .15s ease}
.co-card:hover{border-color:color-mix(in srgb,var(--ui-heading) 45%,var(--ui-rule));box-shadow:0 4px 14px rgba(0,0,0,.08)}
.co-card:focus-within{outline:3px solid var(--ui-focus);outline-offset:2px}
.co-top{display:flex;align-items:center;gap:10px}
.co-icon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:8px;background:var(--ui-paper);color:var(--ui-heading);font-size:22px}
.co-name{margin:0;font-family:var(--ui-display);font-weight:var(--ui-display-weight);font-size:21px;line-height:1.15}
.co-name a{color:var(--ui-heading);text-decoration:none}
.co-name a::after{content:"";position:absolute;inset:0;border-radius:inherit}
.co-name a:focus-visible{outline:none}
.co-card:hover .co-name a{text-decoration:underline}
.co-count{margin:0;font-size:14px;font-weight:650;color:var(--ui-muted);min-height:1.3em}
.co-count b{color:var(--ui-ink)}
.co-what{margin:0;font-size:15px;line-height:1.5;color:var(--ui-muted)}
.co-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:6px}
.co-open{display:inline-flex;align-items:center;gap:4px;font-size:14.5px;font-weight:650;color:var(--ui-heading)}
.co-open svg{font-size:18px}
.co-new{position:relative;z-index:1;display:inline-flex;align-items:center;gap:4px;min-height:40px;padding:0 14px 0 10px;border:1px solid var(--ui-heading);border-radius:var(--si-r-sm);background:transparent;color:var(--ui-heading);font:650 14.5px/1 var(--ui-body);cursor:pointer}
.co-new:hover{background:var(--ui-heading);color:var(--ui-paper)}
.co-new:focus-visible{outline:3px solid var(--ui-focus);outline-offset:2px}
.co-new svg{font-size:20px}
.co-more{display:grid;gap:10px}
.co-more h2{margin:0;font-size:12.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ui-muted)}
.co-links{display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0;list-style:none}
.co-links a{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 14px 0 10px;border:1px solid var(--ui-rule);border-radius:var(--si-r-sm);background:var(--ui-surface);color:var(--ui-ink);font-size:15px;font-weight:600;text-decoration:none}
.co-links a:hover{border-color:var(--ui-heading);color:var(--ui-heading)}
.co-links a:focus-visible{outline:3px solid var(--ui-focus);outline-offset:2px}
.co-links svg{font-size:20px;color:var(--ui-heading)}
@media (prefers-reduced-motion:reduce){.co-card{transition:none}}
`;

function countLine(c: { total: number; drafts: number } | undefined) {
  if (!c) return null;
  return (
    <>
      <b>{c.total}</b> on the website
      {c.drafts ? (
        <>
          {' · '}
          <b>{c.drafts}</b> waiting to publish
        </>
      ) : null}
    </>
  );
}

export function ContentOverview() {
  const linkTo = useStudioLink();
  const router = useRouter();
  const schema = useSchema();
  const { cards, more } = arrange(getDeskModel());
  const counts = useContentCounts(Object.fromEntries(cards.map((c) => [c.open, c.type as string])));
  const go = (open: string) => {
    const link = linkTo({ pane: open });
    return { href: link.href, onClick: (e: MouseEvent) => link.onClick(e) };
  };

  return (
    <KitScope>
      <style>{atScale(CSS)}</style>
      <div className="co">
        <div className="co-head">
          <h1 className="co-title">Content</h1>
          <p className="co-lead">Everything on the website. Pick a list to see it all.</p>
        </div>
        <ul className="co-grid" aria-label="Main lists">
          {cards.map((card) => {
            const type = card.type as string;
            const def = collectionFor(schema, type);
            const Icon = deskPaneIcon(card.pane, type) as ComponentType;
            const c = counts?.[card.open];
            return (
              <li key={card.open} className="co-card">
                <div className="co-top">
                  <span className="co-icon" aria-hidden>
                    <Icon />
                  </span>
                  <h2 className="co-name">
                    <a {...go(card.open)}>{card.title}</a>
                  </h2>
                </div>
                <p className="co-count">{countLine(c)}</p>
                <p className="co-what">{def?.explain}</p>
                <div className="co-foot">
                  <span className="co-open" aria-hidden>
                    Open <ArrowRightIcon />
                  </span>
                  {def?.readOnly ? null : (
                    <button
                      type="button"
                      className="co-new"
                      onClick={() => router.navigateIntent('create', { type })}
                    >
                      <AddIcon aria-hidden />
                      {def?.newLabel}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <nav className="co-more" aria-labelledby="co-more-title">
          <h2 id="co-more-title">Settings and smaller lists</h2>
          <ul className="co-links">
            {more.map((m) => {
              const Icon = deskPaneIcon(m.open, m.type) as ComponentType;
              return (
                <li key={m.open}>
                  <a {...go(m.open)}>
                    <Icon aria-hidden />
                    {m.title}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </KitScope>
  );
}
