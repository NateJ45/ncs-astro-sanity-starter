// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// After Publish: three labelled steps, then a picture of the page that just went live
// =============================================================================
// Draws what editor/publishWatch.tsx knows, in place of its toast (the toast is still
// there if this is not on the page). Saved, Building and Live are three plain steps that
// fill in one by one with the site's accent. While the website builds the card folds to a
// small strip after a few seconds so it is never in the way; when the page is live it
// opens again with a picture of the page (unless `pictures: false`) and "See it".
// Colors, corners and motion come from ui/surface.ts; motion is opacity and transform
// only, and none under prefers-reduced-motion. Docs: docs/agent/studio-interface.md.
// =============================================================================
import { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { CheckmarkIcon } from '@sanity/icons/Checkmark';
import { CloseIcon } from '@sanity/icons/Close';
import { LaunchIcon } from '@sanity/icons/Launch';
import { picturesOn } from '../../../lib/studio-interface';
import { publishNote, subscribePublish, dismissPublishNote } from '../editor/publishWatch';
import { PAGE_PICTURE_CSS, PagePicture } from '../ui/PagePicture';
import { FONT, HAIRLINE, INK, MOTION, RADIUS } from '../ui/surface';

const FOLD_MS = 6000;
const LIVE_MS = 60_000;
const UNSURE_MS = 30_000;

type StepState = 'done' | 'now' | 'next';

const CSS = `
.pbm{position:fixed;z-index:1900000;right:20px;top:88px;width:320px;max-width:calc(100vw - 24px);box-sizing:border-box;background:${INK.card};color:${INK.ink};border:${HAIRLINE};border-radius:${RADIUS.md};box-shadow:0 12px 32px -12px color-mix(in srgb, ${INK.ink} 38%, transparent);font-family:${FONT.body};animation:pbm-in ${MOTION.glide} ${MOTION.easeOut} both}
.pbm *{box-sizing:border-box}
.pbm__in{display:grid;gap:12px;padding:14px}
.pbm__top{display:flex;align-items:start;gap:8px}
.pbm__title{margin:0;flex:1 1 auto;min-width:0;font:400 19px/1.2 ${FONT.display}}
.pbm__body{margin:0;font-size:14px;line-height:1.45;color:${INK.muted}}
.pbm__x{flex:none;display:grid;place-items:center;width:32px;height:32px;margin:-4px -6px -4px 0;border:0;border-radius:${RADIUS.sm};background:none;color:${INK.muted};font-size:20px;cursor:pointer}
.pbm__x:hover{background:${INK.soft};color:${INK.ink}}
.pbm__see{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:42px;border-radius:${RADIUS.sm};background:${INK.accent};color:${INK.onAccent};font-weight:600;font-size:15px;text-decoration:none}
.pbm__see:hover{background:${INK.accentDark}}
.pbm__shot{display:block;border-radius:${RADIUS.pic};animation:pbm-in ${MOTION.reveal} ${MOTION.easeOut} both}
.pbm__shot .pgp{width:100%}
.pbm--fold{width:232px;cursor:pointer}
.pbm--fold .pbm__in{padding:10px 12px;gap:0}
.pbm__unfold{all:unset;display:block;cursor:pointer;border-radius:${RADIUS.sm}}
.pbm :is(.pbm__x,.pbm__see,.pbm__shot,.pbm__unfold):focus-visible{outline:2px solid ${INK.ring};outline-offset:2px}
.pbm__sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}

.pbm__steps{display:flex;margin:0;padding:0;list-style:none}
.pbm__step{position:relative;flex:1 1 0;min-width:0;display:grid;justify-items:start;gap:6px;font-size:13px;font-weight:600;color:${INK.muted}}
.pbm__step::after{content:"";position:absolute;top:10px;left:28px;right:6px;height:2px;border-radius:1px;background:${INK.rule}}
.pbm__step:last-child::after{display:none}
.pbm__step[data-state=done]::after{background:${INK.accent}}
.pbm__dot{position:relative;display:grid;place-items:center;width:22px;height:22px;border-radius:${RADIUS.sm};border:2px solid ${INK.rule};background:${INK.card};color:${INK.onAccent};font-size:16px}
.pbm__step[data-state=done]{color:${INK.ink}}
.pbm__step[data-state=done] .pbm__dot{background:${INK.accent};border-color:${INK.accent}}
.pbm__step[data-state=now]{color:${INK.ink}}
.pbm__step[data-state=now] .pbm__dot{border-color:${INK.accent}}
.pbm__step[data-state=now] .pbm__dot::after{content:"";width:8px;height:8px;border-radius:2px;background:${INK.accent};animation:pbm-pulse 1.2s ease-in-out infinite}
@keyframes pbm-in{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
@keyframes pbm-pulse{0%,100%{opacity:1}50%{opacity:.3}}
@media (max-width:640px){.pbm{right:12px;left:12px;top:76px;width:auto}.pbm--fold{left:auto;width:232px}.pbm__x{width:44px;height:44px;margin:-10px -10px -10px 0}}
@media (prefers-reduced-motion:reduce){.pbm,.pbm__shot,.pbm__dot::after{animation:none!important}}
`;

/** Saved, Building, Live: plain labelled steps in the site's accent. */
function Steps({ steps }: { steps: { word: string; state: StepState }[] }) {
  return (
    <ol className="pbm__steps" aria-hidden>
      {steps.map((s) => (
        <li key={s.word} className="pbm__step" data-state={s.state}>
          <span className="pbm__dot">{s.state === 'done' ? <CheckmarkIcon /> : null}</span>
          {s.word}
        </li>
      ))}
    </ol>
  );
}

export function PublishMoment() {
  const note = useSyncExternalStore(subscribePublish, publishNote);
  const [folded, setFolded] = useState(false);
  const phase = note?.phase;
  const key = note ? `${note.n}-${phase}` : '';

  useEffect(() => {
    setFolded(false);
    if (!phase) return;
    const timer = window.setTimeout(
      () => (phase === 'updating' ? setFolded(true) : dismissPublishNote()),
      phase === 'updating' ? FOLD_MS : phase === 'live' ? LIVE_MS : UNSURE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [key, phase]);

  if (!note || typeof document === 'undefined') return null;
  const gone = note.kind === 'remove';
  const steps: { word: string; state: StepState }[] = [
    { word: gone ? 'Taken off' : 'Saved', state: 'done' },
    { word: 'Building', state: phase === 'live' ? 'done' : phase === 'updating' ? 'now' : 'next' },
    { word: gone ? 'Gone' : 'Live', state: phase === 'live' ? 'done' : 'next' },
  ];
  const live = phase === 'live' && note.url;
  return createPortal(
    <aside className={folded ? 'pbm pbm--fold' : 'pbm'} aria-label="Website update">
      <style>{CSS + PAGE_PICTURE_CSS}</style>
      <span className="pbm__sr" role="status">
        {note.copy.title}
      </span>
      <div className="pbm__in">
        {folded ? (
          <button
            type="button"
            className="pbm__unfold"
            aria-label={`${note.copy.title} Show more`}
            onClick={() => setFolded(false)}
          >
            <Steps steps={steps} />
          </button>
        ) : (
          <>
            <div className="pbm__top">
              <p className="pbm__title">{note.copy.title}</p>
              <button
                type="button"
                className="pbm__x"
                aria-label="Hide this note"
                onClick={dismissPublishNote}
              >
                <CloseIcon aria-hidden />
              </button>
            </div>
            <Steps steps={steps} />
            {live ? (
              <>
                {picturesOn() && note.path ? (
                  <a
                    className="pbm__shot"
                    href={note.url!}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-hidden
                    tabIndex={-1}
                  >
                    <PagePicture path={note.path} key={note.n} />
                  </a>
                ) : null}
                <a className="pbm__see" href={note.url!} target="_blank" rel="noopener noreferrer">
                  See it
                  <LaunchIcon aria-hidden />
                  <span className="pbm__sr">(opens in a new tab)</span>
                </a>
              </>
            ) : (
              <p className="pbm__body">{note.copy.body}</p>
            )}
          </>
        )}
      </div>
    </aside>,
    document.body,
  );
}
