// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// The blocks of a guide, drawn quietly, like a page in a wiki (PORTS.md card 242)
// =============================================================================
// The kinds and what they are for: KitGuideBlock in src/lib/guide-wiki.ts. Every kind from
// card 41 on is drawn; a retired one ('video') and an unknown one draw nothing.
// =============================================================================

import { useContext, useEffect, useId, useRef, useState } from 'react';
import { BulbOutlineIcon } from '@sanity/icons/BulbOutline';
import { ChevronRightIcon } from '@sanity/icons/ChevronRight';
import { InfoOutlineIcon } from '@sanity/icons/InfoOutline';
import { WarningOutlineIcon } from '@sanity/icons/WarningOutline';
import { resolveShot } from '../../../lib/studio-look';
import {
  isSection,
  readTicks,
  stepSee,
  stepText,
  ticksKey,
  type KitGuideBlock,
} from '../../../lib/guide-wiki';
import { guideSectionId } from '../../../lib/studio-kit';
import { GUIDE_SHOTS } from '../../guides/shots';
import { siteStorage } from '../shared';
import { GuideShot, Stone, useLookTokens, type Tone } from '../ui';
import { GuideLinks, GuideText } from './links';

const TONES: Record<string, Tone> = {
  primary: 'note',
  note: 'note',
  positive: 'tip',
  tip: 'tip',
  caution: 'careful',
  critical: 'careful',
  careful: 'careful',
  why: 'note',
  default: 'plain',
};
const TONE_WORDS = { note: 'Good to know', tip: 'Tip', careful: 'Careful', plain: '' };
const TONE_ICONS = {
  note: InfoOutlineIcon,
  tip: BulbOutlineIcon,
  careful: WarningOutlineIcon,
  plain: InfoOutlineIcon,
};

function Callout({ block }: { block: Extract<KitGuideBlock, { kind: 'callout' }> }) {
  const tone = TONES[block.tone ?? 'default'] ?? 'plain';
  const t = useLookTokens().tones[tone];
  const word = block.tone === 'why' ? 'Why' : TONE_WORDS[tone];
  const Icon = TONE_ICONS[tone];
  return (
    <aside
      className="wk-callout"
      style={{ background: t.bg, borderLeftColor: t.mark, ['--wk-tone' as string]: t.title }}
    >
      {(block.title || word) && (
        <p className="wk-callout__head">
          <Icon />
          {word && <span className="wk-callout__word">{word}</span>}
          {block.title && (
            <strong>
              <GuideText text={block.title} />
            </strong>
          )}
        </p>
      )}
      <p>
        <GuideText text={block.text} />
      </p>
    </aside>
  );
}

/** Boxes to tick. A line is remembered by its words, so a reworded one starts unticked. */
export function Checklist({
  slug,
  items,
  doneWord = 'done',
}: {
  slug: string;
  items: string[];
  doneWord?: string;
}) {
  const [ticks, setTicks] = useState<string[]>(() => {
    try {
      return readTicks(siteStorage()?.getItem(ticksKey(slug)));
    } catch {
      return [];
    }
  });
  const done = items.filter((i) => ticks.includes(i)).length;
  const save = (change: (now: string[]) => string[]) => {
    // Read again first: the page may hold two lists, or another tab may have ticked one.
    const store = siteStorage();
    let now = ticks;
    try {
      now = store ? readTicks(store.getItem(ticksKey(slug))) : ticks;
      const next = change(now);
      store?.setItem(ticksKey(slug), JSON.stringify(next));
      setTicks(next);
    } catch {
      setTicks(change(now)); // storage blocked: the ticks last until the page closes
    }
  };
  return (
    <div className="wk-checks">
      <ul>
        {items.map((item) => (
          <li key={item}>
            <label>
              <input
                type="checkbox"
                checked={ticks.includes(item)}
                onChange={(e) => {
                  const on = e.currentTarget.checked;
                  save((now) => (on ? [...now, item] : now.filter((x) => x !== item)));
                }}
              />
              <span>
                <GuideText text={item} />
              </span>
            </label>
          </li>
        ))}
      </ul>
      <p className="wk-checks__foot" data-kit-noprint="">
        <span role="status">{`${done} of ${items.length} ${doneWord}`}</span>
        {done > 0 && (
          <button
            type="button"
            className="wk-link"
            onClick={() => save((now) => now.filter((x) => !items.includes(x)))}
          >
            Clear the ticks
          </button>
        )}
      </p>
    </div>
  );
}

function Fold({
  slug,
  block,
  section,
}: {
  slug: string;
  block: Extract<KitGuideBlock, { kind: 'fold' }>;
  section?: string;
}) {
  const wanted = isSection(section, block.title);
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!wanted || !d) return;
    d.open = true;
    d.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior });
    const timer = window.setTimeout(
      () => d.querySelector('summary')?.focus({ preventScroll: true }),
      80,
    );
    return () => window.clearTimeout(timer);
  }, [wanted]);
  return (
    <details ref={ref} className="wk-fold" id={guideSectionId(slug, block.title)}>
      <summary>
        <ChevronRightIcon />
        <span>
          <GuideText text={block.title} />
        </span>
      </summary>
      <div className="wk-fold__body">
        {block.body.map((b, i) => (
          <GuideBlock key={i} slug={slug} block={b} />
        ))}
      </div>
    </details>
  );
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  // The roles are written out because a phone draws each row as a small stack, and a browser
  // drops a table's meaning once its cells stop being laid out as cells.
  return (
    <table className="wk-table" role="table">
      <thead role="rowgroup">
        <tr role="row">
          {head.map((h) => (
            <th key={h} role="columnheader" scope="col">
              <GuideText text={h} />
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {rows.map((row, i) => (
          <tr key={i} role="row">
            {row.map((cell, j) => (
              <td key={j} role="cell">
                {j > 0 && (
                  <span className="wk-table__label" aria-hidden>
                    {head[j]}
                  </span>
                )}
                <span>
                  <GuideText text={cell} />
                </span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Where({ block }: { block: Extract<KitGuideBlock, { kind: 'path' }> }) {
  const { linkTo } = useContext(GuideLinks);
  const out = block.link && 'url' in block.link ? block.link.url : null;
  const go = block.link && !('url' in block.link) && linkTo ? linkTo(block.link) : null;
  return (
    <div className="wk-where">
      <span className="wk-where__word">Where</span>
      <ol>
        {block.items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ol>
      {go && (
        <a href={go.href} onClick={go.onClick} data-kit-noprint="">
          Take me there
        </a>
      )}
      {out && /^https:\/\//.test(out) && (
        <a href={out} target="_blank" rel="noopener noreferrer">
          Take me there <span className="wk-where__new">(opens in a new tab)</span>
        </a>
      )}
    </div>
  );
}

/** Words to paste somewhere else. Where the browser refuses the clipboard, they are selected instead. */
function CopyText({ block }: { block: Extract<KitGuideBlock, { kind: 'copy' }> }) {
  const words = useRef<HTMLParagraphElement>(null);
  const [said, setSaid] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(block.text);
      setSaid('Copied');
    } catch {
      if (words.current) window.getSelection()?.selectAllChildren(words.current);
      setSaid('Selected. Press Ctrl C, or Cmd C on a Mac.');
    }
  };
  return (
    <div className="wk-copy">
      <div className="wk-copy__head">
        <span>{block.label ?? 'Words to copy'}</span>
        <span className="wk-copy__do" data-kit-noprint="">
          <span role="status">{said}</span>
          <button
            type="button"
            className="wk-link"
            aria-label={`Copy: ${block.label ?? 'the words below'}`}
            onClick={copy}
          >
            Copy
          </button>
        </span>
      </div>
      <p ref={words}>{block.text}</p>
    </div>
  );
}

export function GuideBlock({
  slug,
  block,
  section,
}: {
  slug: string;
  block: KitGuideBlock;
  /** The heading or fold-out the page was opened at. */
  section?: string;
}) {
  const id = useId();
  switch (block.kind) {
    case 'p':
      return (
        <p>
          <GuideText text={block.text} />
        </p>
      );
    case 'steps':
      return (
        <ol className="wk-steps">
          {block.items.map((t, i) => (
            <li key={`${id}${i}`}>
              <span className="wk-steps__n" aria-hidden>
                <Stone index={i} n={i + 1} size={30} />
              </span>
              <div>
                <GuideText text={stepText(t)} />
                {stepSee(t) && (
                  <p className="wk-steps__see">
                    <b>You will see</b> <GuideText text={stepSee(t)} />
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      );
    case 'bullets':
      return (
        <ul className="wk-bullets">
          {block.items.map((t, i) => (
            <li key={i}>
              <GuideText text={t} />
            </li>
          ))}
        </ul>
      );
    case 'checklist':
      return <Checklist slug={slug} items={block.items} />;
    case 'path':
      return <Where block={block} />;
    case 'callout':
      return <Callout block={block} />;
    case 'fold':
      return <Fold slug={slug} block={block} section={section} />;
    case 'table':
      return <Table head={block.head} rows={block.rows} />;
    case 'copy':
      return <CopyText block={block} />;
    case 'shot': {
      const shot = resolveShot(block, GUIDE_SHOTS);
      return shot ? <GuideShot shot={shot} /> : null;
    }
    case 'quote':
      return (
        <blockquote className="wk-quote">
          <p>
            <GuideText text={block.text} />
          </p>
          {block.cite && <footer>{block.cite}</footer>}
        </blockquote>
      );
    default:
      // 'h' and 'seealso' are drawn by the page; 'video' is retired.
      return null;
  }
}
