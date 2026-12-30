import type { MarkerShape } from '@/lib/front-range/map';

/** 'stack' marks a place whose organizations belong to different groups. */
export type GlyphShape = MarkerShape | 'stack';

const SHAPES: Record<GlyphShape, React.ReactNode> = {
  plus: <path d="M6 2h4v4h4v4h-4v4H6v-4H2V6h4z" />,
  diamond: <path d="M8 1l7 7-7 7-7-7z" />,
  triangle: <path d="M8 2l6.5 12h-13z" />,
  square: <rect x="2.5" y="2.5" width="11" height="11" />,
  pentagon: <path d="M8 1.5l6.7 4.9-2.6 7.8H3.9L1.3 6.4z" />,
  circle: <circle cx="8" cy="8" r="6" />,
  ring: <circle cx="8" cy="8" r="4.75" fill="none" stroke="currentColor" strokeWidth="2.5" />,
  stack: (
    <>
      <rect x="1.5" y="5.5" width="8" height="8" />
      <path d="M5.5 3.5v-1h9v9h-3" fill="none" stroke="currentColor" strokeWidth="2" />
    </>
  ),
};

/** The marker shape for a group. It takes the text color of its parent. */
export function Glyph({ shape, size = 14 }: { shape: GlyphShape; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">
      {SHAPES[shape]}
    </svg>
  );
}
