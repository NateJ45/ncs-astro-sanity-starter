// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// The Pages table's picture of each page, with a bigger one beside it on hover.
// The big one is a convenience for a mouse: it takes no clicks or focus, and the row's own
// words and link say everything it shows. Wide screens only (CollectionTableView decides).
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PagePicture } from '../ui/PagePicture';
import { INK, MOTION, RADIUS } from '../ui/surface';

const BIG_W = 400;
const BIG_H = 300;
const WAIT_MS = 280;

export const ROW_PICTURE_CSS = `
.ct-page{position:relative;z-index:1;display:block;width:72px;flex:none}
.ct-page .pgp{width:72px;border-radius:5px}
.ct-page--none{height:45px;border-radius:5px;border:1px dashed ${INK.rule};box-sizing:border-box}
.ct-big{position:fixed;z-index:1800000;width:${BIG_W}px;padding:6px;box-sizing:border-box;background:${INK.card};border:1px solid ${INK.rule};border-radius:${RADIUS.md};box-shadow:0 18px 44px -16px color-mix(in srgb, ${INK.ink} 45%, transparent);pointer-events:none;animation:ct-big ${MOTION.base} ${MOTION.ease} both}
.ct-big .pgp{width:100%}
@keyframes ct-big{from{opacity:0;transform:translateX(-6px) scale(.985)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.ct-big{animation:none}}
`;

export function RowPicture({ path }: { path: string | null }) {
  const ref = useRef<HTMLSpanElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  const hide = () => {
    window.clearTimeout(timer.current);
    setAt(null);
  };
  useEffect(() => {
    if (!at) return;
    window.addEventListener('scroll', hide, true);
    return () => window.removeEventListener('scroll', hide, true);
  }, [at]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  if (!path) return <span className="ct-page ct-page--none" aria-hidden />;
  return (
    <span
      ref={ref}
      className="ct-page"
      onMouseEnter={() => {
        timer.current = window.setTimeout(() => {
          const r = ref.current?.getBoundingClientRect();
          if (!r) return;
          setAt({
            left: Math.min(r.right + 12, window.innerWidth - BIG_W - 12),
            top: Math.max(12, Math.min(r.top - 40, window.innerHeight - BIG_H - 12)),
          });
        }, WAIT_MS);
      }}
      onMouseLeave={hide}
      // It sits over the row's link, so a click on it opens the page too.
      onClick={() =>
        ref.current?.closest('.ct-row')?.querySelector<HTMLElement>('.ct-link a')?.click()
      }
      aria-hidden
    >
      <PagePicture path={path} />
      {at
        ? createPortal(
            <div className="ct-big" style={at} aria-hidden>
              <PagePicture path={path} ratio={4 / 3} />
            </div>,
            document.body,
          )
        : null}
    </span>
  );
}
