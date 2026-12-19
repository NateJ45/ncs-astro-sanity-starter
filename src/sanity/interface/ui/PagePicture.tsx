// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// A small picture of a page on the live website
// =============================================================================
// The real page in a frame, scaled down, so it is never out of date and nothing has to
// take or store screenshots. Scripts are off (sandbox without allow-scripts), so the
// site's analytics never run; it takes no clicks and no focus, and screen readers skip it
// (the words beside it say which page it is). Same origin only: the Studio is embedded at
// /studio on the website it edits.
//
// The website must let its own pages be framed: `frame-ancestors 'self'` in public/_headers
// and no `X-Frame-Options: DENY`. A site that cannot allows that sets `pictures: false` in
// studioInterface.config.ts, and every caller of this file draws without it (picturesOn()).
// Docs: docs/agent/studio-interface.md ("Page pictures").
//
// A list can show many, so a frame loads only once it is near the screen and only
// MAX_LOADING load at a time. Until it has painted, the surface ground shows.
// =============================================================================
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { HAIRLINE, INK, MOTION, RADIUS } from './surface';

/** The page's size inside the picture: a laptop screen. */
const PAGE_W = 1280;
const MAX_LOADING = 2;
/** A page that never finishes gives its turn away. */
const TURN_MS = 8000;

let loading = 0;
const waiting: (() => void)[] = [];
function next() {
  while (loading < MAX_LOADING && waiting.length) {
    loading += 1;
    waiting.shift()!();
  }
}
/** Ask for a turn to load; the returned function gives it back (or leaves the line). */
function takeTurn(start: () => void): () => void {
  let state: 'waiting' | 'has' | 'done' = 'waiting';
  const go = () => {
    state = 'has';
    start();
  };
  waiting.push(go);
  next();
  return () => {
    if (state === 'has') loading -= 1;
    else if (state === 'waiting') waiting.splice(waiting.indexOf(go), 1);
    state = 'done';
    next();
  };
}

// The frame shows the page as a visitor sees it: the browser's own canvas (light) behind it, in
// either Studio theme, because a site's page paints its own background over that.
export const PAGE_PICTURE_CSS = `
.pgp{position:relative;display:block;overflow:hidden;flex:none;background:${INK.soft};border:${HAIRLINE};border-radius:${RADIUS.pic}}
.pgp iframe{position:absolute;top:0;left:0;max-width:none;max-height:none;border:0;transform-origin:0 0;pointer-events:none;color-scheme:light;background:Canvas;transition:opacity ${MOTION.base} ease}
@media (prefers-reduced-motion:reduce){.pgp iframe{transition:none}}
`;

export function PagePicture({
  path,
  ratio = 16 / 10,
  className,
  style,
}: {
  /** The page's own path ("/give/"), with its slash. */
  path: string;
  ratio?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const [scale, setScale] = useState(0);
  const [near, setNear] = useState(false);
  const [turn, setTurn] = useState(false);
  const [shown, setShown] = useState(false);
  const giveBack = useRef<() => void>(() => undefined);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setScale(el.clientWidth / PAGE_W);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setNear(true), {
      rootMargin: '200px',
    });
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!near) return;
    setShown(false);
    const back = takeTurn(() => setTurn(true));
    giveBack.current = back;
    const timer = window.setTimeout(back, TURN_MS);
    return () => {
      window.clearTimeout(timer);
      back();
    };
  }, [near, path]);

  return (
    <span
      ref={box}
      className={['pgp', className].filter(Boolean).join(' ')}
      style={{ aspectRatio: ratio, ...style }}
      aria-hidden
    >
      {turn && scale > 0 ? (
        <iframe
          key={path}
          title=""
          src={path}
          tabIndex={-1}
          sandbox="allow-same-origin"
          onLoad={() => {
            setShown(true);
            giveBack.current();
          }}
          style={{
            width: PAGE_W,
            height: PAGE_W / ratio,
            transform: `scale(${scale})`,
            opacity: shown ? 1 : 0,
          }}
        />
      ) : null}
    </span>
  );
}
