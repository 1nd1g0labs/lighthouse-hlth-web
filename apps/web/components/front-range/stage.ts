import type { GeoWindow } from '@/lib/front-range/map';
import type { TerrainMeta } from '@/lib/front-range/terrain';

/** What a view tells the page after each redraw, so the markers can follow it. */
export interface StageView {
  /** Where a point on the ground lands on the screen, in pixels from the top left of the view. */
  project: (lon: number, lat: number) => { x: number; y: number; visible: boolean };
  /** Screen pixels per kilometer at the middle of the view. */
  pxPerKm: number;
  width: number;
  height: number;
  /** Radians the view is turned away from north-up. */
  bearing: number;
}

/** What the page can ask a view to do. Both views answer the same calls. */
export interface StageHandle {
  zoomBy(factor: number): void;
  turnBy(radians: number): void;
  tiltBy(radians: number): void;
  /** Frames an area, or the whole map when given null. */
  show(area: GeoWindow | null): void;
  /** On while the map fills the screen: every drag, pinch and wheel turn then belongs to the map, none to the page. */
  setImmersive(on: boolean): void;
}

export interface MapLines {
  i25: number[][];
  mountainFront: number[][];
}

export interface StageProps {
  heights: Uint16Array;
  meta: TerrainMeta;
  lines: MapLines;
  reducedMotion: boolean;
  handle: { current: StageHandle | null };
  onView: (view: StageView) => void;
  onFail?: () => void;
}

export const LINE_COLORS = { i25: '#C4633D', mountainFront: '#2A2E2A' };

/** The closest either view zooms in, in screen pixels per kilometer. */
export const MAX_PX_PER_KM = 220;
