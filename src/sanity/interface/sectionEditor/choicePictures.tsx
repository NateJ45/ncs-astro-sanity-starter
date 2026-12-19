// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// choicePictures - the small drawings on the section editor's picture cards
// =============================================================================
// One drawing per option value, filed under the field's key from
// PICTURE_CHOICE_FIELDS in src/lib/section-editor.ts (`type.field`, or
// `*.field` for a choice many sections share). Each drawing is a tiny wireframe
// of the section as the site lays it out: a heading bar, text lines, a photo,
// a button. They show shape, side and size only, never a color the editor could
// pick (rule 9).
//
// The colors are the Studio's own --si-* variables, so a reskin and the dark
// scheme redraw them. An option with no drawing here still shows as a card with
// its words, so adding an option to a schema never breaks the input. A site
// draws its own with `sections.drawings` in studioInterface.config.ts.
// =============================================================================

import type { ReactNode } from 'react';
import { ui } from '../../../lib/studio-interface';

const C = {
  paper: 'var(--si-ground)',
  card: 'var(--si-card)',
  ink: 'var(--si-ink)',
  muted: 'var(--si-soft)',
  line: 'var(--si-muted)',
  border: 'var(--si-rule)',
  accent: 'var(--si-accent)',
  deep: 'var(--si-rail)',
  tint: 'var(--si-tint)',
};

const W = 120;
const H = 76;

/** The drawing's frame: the page ground with a hairline edge. */
function Frame({ children, ground = C.paper }: { children: ReactNode; ground?: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" aria-hidden="true" focusable="false">
      <rect x="0.5" y="0.5" width={W - 1} height={H - 1} rx="6" fill={ground} stroke={C.border} />
      {children}
    </svg>
  );
}

/** A heading bar and text lines starting at (x, y). */
function Words({
  x,
  y,
  w,
  lines = 3,
  ink = C.ink,
  soft = C.line,
  center = false,
  button = false,
}: {
  x: number;
  y: number;
  w: number;
  lines?: number;
  ink?: string;
  soft?: string;
  center?: boolean;
  button?: boolean;
}) {
  const head = w * 0.7;
  const widths = [1, 0.86, 0.66, 0.9].slice(0, lines);
  const at = (lw: number) => (center ? x + (w - lw) / 2 : x);
  return (
    <g>
      <rect x={at(head)} y={y} width={head} height={5} rx={1.5} fill={ink} />
      {widths.map((f, i) => (
        <rect
          key={i}
          x={at(w * f)}
          y={y + 10 + i * 5}
          width={w * f}
          height={2.4}
          rx={1.2}
          fill={soft}
          opacity={0.55}
        />
      ))}
      {button && (
        <rect
          x={at(w * 0.42)}
          y={y + 12 + lines * 5}
          width={w * 0.42}
          height={6}
          rx={3}
          fill={C.accent}
        />
      )}
    </g>
  );
}

/** A photo: a soft field with a hill and a sun, the universal picture sign. */
function Photo({ x, y, w, h, r = 3 }: { x: number; y: number; w: number; h: number; r?: number }) {
  const id = `clip-${x}-${y}-${w}-${h}`;
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <rect x={x} y={y} width={w} height={h} rx={r} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <rect x={x} y={y} width={w} height={h} fill={C.tint} />
        <circle cx={x + w * 0.72} cy={y + h * 0.32} r={Math.min(w, h) * 0.1} fill={C.card} />
        <path
          d={`M${x - 2} ${y + h} L${x + w * 0.35} ${y + h * 0.55} L${x + w * 0.6} ${y + h * 0.78} L${x + w * 0.78} ${y + h * 0.62} L${x + w + 2} ${y + h} Z`}
          fill={C.accent}
          opacity={0.35}
        />
      </g>
    </g>
  );
}

/** A small ornament: a dot between two short lines. */
function Ornament({ x, y }: { x: number; y: number }) {
  return (
    <g fill={C.accent}>
      <rect x={x} y={y + 3.2} width={7} height={1.6} rx={0.8} />
      <circle cx={x + 11.5} cy={y + 4} r={2.6} />
      <rect x={x + 16} y={y + 3.2} width={7} height={1.6} rx={0.8} />
    </g>
  );
}

function Tiles({ n }: { n: number }) {
  const gap = 5;
  const pad = 12;
  const w = (W - pad * 2 - gap * (n - 1)) / n;
  return (
    <Frame>
      <rect x={pad} y={10} width={44} height={4.5} rx={1.5} fill={C.ink} />
      {Array.from({ length: n * 2 }, (_, i) => (
        <Photo
          key={i}
          x={pad + (i % n) * (w + gap)}
          y={22 + Math.floor(i / n) * 24}
          w={w}
          h={20}
          r={2}
        />
      ))}
    </Frame>
  );
}

type Drawings = Record<string, () => ReactNode>;

const CHOICE_PICTURES: Record<string, Drawings> = {
  'heroSection.heroStyle': {
    standard: () => (
      <Frame>
        <Words x={10} y={22} w={50} button />
        <Photo x={70} y={12} w={40} h={52} />
      </Frame>
    ),
    photo: () => (
      <Frame>
        <Photo x={0.5} y={0.5} w={W - 1} h={H - 1} r={6} />
        <rect x="0.5" y="0.5" width={W - 1} height={H - 1} rx="6" fill={C.deep} opacity={0.45} />
        <Words x={20} y={24} w={80} center ink={C.card} soft={C.card} lines={2} button />
      </Frame>
    ),
  },
  'heroSection.size': {
    tall: () => (
      <Frame>
        <rect x="0.5" y="0.5" width={W - 1} height={56} rx="6" fill={C.muted} />
        <Words x={12} y={18} w={56} lines={2} button />
        <rect x={12} y={63} width={70} height={2.4} rx={1.2} fill={C.line} opacity={0.4} />
        <rect x={12} y={68} width={52} height={2.4} rx={1.2} fill={C.line} opacity={0.4} />
      </Frame>
    ),
    short: () => (
      <Frame>
        <rect x="0.5" y="0.5" width={W - 1} height={30} rx="6" fill={C.muted} />
        <Words x={12} y={9} w={56} lines={1} />
        <Words x={12} y={40} w={90} lines={4} ink={C.line} />
      </Frame>
    ),
  },
  'richTextSection.width': {
    normal: () => (
      <Frame>
        <Words x={12} y={14} w={96} lines={4} />
        <rect x={12} y={50} width={90} height={2.4} rx={1.2} fill={C.line} opacity={0.55} />
        <rect x={12} y={55} width={80} height={2.4} rx={1.2} fill={C.line} opacity={0.55} />
      </Frame>
    ),
    narrow: () => (
      <Frame>
        <Words x={34} y={12} w={52} lines={4} />
        <rect x={34} y={48} width={50} height={2.4} rx={1.2} fill={C.line} opacity={0.55} />
        <rect x={34} y={53} width={44} height={2.4} rx={1.2} fill={C.line} opacity={0.55} />
        <rect x={34} y={58} width={48} height={2.4} rx={1.2} fill={C.line} opacity={0.55} />
      </Frame>
    ),
  },
  'richTextSection.align': {
    left: () => (
      <Frame>
        <Words x={14} y={18} w={80} lines={4} />
      </Frame>
    ),
    center: () => (
      <Frame>
        <Words x={20} y={18} w={80} lines={4} center />
      </Frame>
    ),
  },
  'imageTextSection.imageSide': {
    left: () => (
      <Frame>
        <Photo x={10} y={12} w={42} h={52} />
        <Words x={60} y={22} w={48} button />
      </Frame>
    ),
    right: () => (
      <Frame>
        <Words x={12} y={22} w={48} button />
        <Photo x={68} y={12} w={42} h={52} />
      </Frame>
    ),
  },
  'spacerSection.variant': {
    ornament: () => (
      <Frame>
        <Words x={12} y={8} w={70} lines={1} ink={C.line} />
        <path d={`M14 40 H46 M74 40 H106`} stroke={C.border} strokeWidth={1.2} />
        <Ornament x={48.5} y={36} />
        <Words x={12} y={56} w={70} lines={1} ink={C.line} />
      </Frame>
    ),
    line: () => (
      <Frame>
        <Words x={12} y={8} w={70} lines={1} ink={C.line} />
        <path d={`M14 40 H106`} stroke={C.line} strokeWidth={1.2} opacity={0.6} />
        <Words x={12} y={56} w={70} lines={1} ink={C.line} />
      </Frame>
    ),
    space: () => (
      <Frame>
        <Words x={12} y={8} w={70} lines={1} ink={C.line} />
        <rect
          x={14}
          y={30}
          width={92}
          height={20}
          rx={3}
          fill="none"
          stroke={C.line}
          strokeDasharray="3 3"
          opacity={0.6}
        />
        <path
          d="M60 33 V47 M57 36 L60 33 L63 36 M57 44 L60 47 L63 44"
          stroke={C.line}
          strokeWidth={1.1}
          fill="none"
          opacity={0.8}
        />
        <Words x={12} y={56} w={70} lines={1} ink={C.line} />
      </Frame>
    ),
  },
  'logoStripSection.layout': {
    row: () => (
      <Frame>
        <rect x={12} y={14} width={40} height={4.5} rx={1.5} fill={C.ink} />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={12 + i * 20} y={34} width={16} height={10} rx={2} fill={C.muted} />
        ))}
      </Frame>
    ),
    grid: () => (
      <Frame>
        <rect x={12} y={10} width={40} height={4.5} rx={1.5} fill={C.ink} />
        {Array.from({ length: 8 }, (_, i) => (
          <rect
            key={i}
            x={12 + (i % 4) * 25}
            y={24 + Math.floor(i / 4) * 18}
            width={21}
            height={12}
            rx={2}
            fill={C.muted}
          />
        ))}
      </Frame>
    ),
  },
  'embedSection.heightHint': {
    short: () => (
      <Frame>
        <rect x={12} y={10} width={40} height={4.5} rx={1.5} fill={C.ink} />
        <rect x={12} y={22} width={96} height={20} rx={3} fill={C.card} stroke={C.border} />
      </Frame>
    ),
    medium: () => (
      <Frame>
        <rect x={12} y={10} width={40} height={4.5} rx={1.5} fill={C.ink} />
        <rect x={12} y={22} width={96} height={34} rx={3} fill={C.card} stroke={C.border} />
      </Frame>
    ),
    tall: () => (
      <Frame>
        <rect x={12} y={10} width={40} height={4.5} rx={1.5} fill={C.ink} />
        <rect x={12} y={22} width={96} height={48} rx={3} fill={C.card} stroke={C.border} />
      </Frame>
    ),
  },
  'buttonRowSection.layout': {
    buttons: () => (
      <Frame>
        <Words x={12} y={14} w={60} lines={1} />
        {[0, 1, 2].map((i) => (
          <rect key={i} x={12 + i * 32} y={42} width={28} height={9} rx={4.5} fill={C.accent} />
        ))}
      </Frame>
    ),
    cards: () => (
      <Frame>
        <Words x={12} y={10} w={60} lines={1} />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <rect
              x={12 + i * 33}
              y={32}
              width={29}
              height={32}
              rx={3}
              fill={C.card}
              stroke={C.border}
            />
            <rect x={16 + i * 33} y={37} width={18} height={3.5} rx={1.2} fill={C.ink} />
            <rect
              x={16 + i * 33}
              y={44}
              width={20}
              height={2.2}
              rx={1.1}
              fill={C.line}
              opacity={0.55}
            />
            <rect
              x={16 + i * 33}
              y={49}
              width={16}
              height={2.2}
              rx={1.1}
              fill={C.line}
              opacity={0.55}
            />
          </g>
        ))}
      </Frame>
    ),
  },
  '*.columns': {
    '2': () => <Tiles n={2} />,
    '3': () => <Tiles n={3} />,
    '4': () => <Tiles n={4} />,
  },
};

/** The drawings for one field's choices: the site's own first, then the family's. */
export const drawingsFor = (key: string): Drawings => ({
  ...CHOICE_PICTURES[key],
  ...ui().sections?.drawings?.[key],
});
