// Reads the hosted elevation grid and turns it into positions and colors.
// The 3D relief and the flat map both draw from these functions, so they match.
// No imports, so the tests can load this file directly.

export interface TerrainMeta {
  width: number;
  height: number;
  west: number;
  east: number;
  south: number;
  north: number;
  minElevation?: number;
  maxElevation?: number;
}

export type Heights = ArrayLike<number>;

const KM_PER_DEGREE = 111.32;

/** How much taller the relief is drawn than it really is, so the plains do not read as flat paper. */
export const RELIEF_EXAGGERATION = 2.6;

/** The size of the mapped area in kilometers, measured at its middle latitude. */
export function worldSize(meta: TerrainMeta): { widthKm: number; depthKm: number } {
  const midLat = (meta.south + meta.north) / 2;
  return {
    widthKm: (meta.east - meta.west) * KM_PER_DEGREE * Math.cos((midLat * Math.PI) / 180),
    depthKm: (meta.north - meta.south) * KM_PER_DEGREE,
  };
}

/** Kilometers from the middle of the map: x grows to the east, z grows to the south. */
export function toWorld(meta: TerrainMeta, lon: number, lat: number): { x: number; z: number } {
  const { widthKm, depthKm } = worldSize(meta);
  return {
    x: ((lon - meta.west) / (meta.east - meta.west) - 0.5) * widthKm,
    z: (0.5 - (lat - meta.south) / (meta.north - meta.south)) * depthKm,
  };
}

/** Elevation in meters at a point, blended between the four nearest cell centers. Row 0 is the north edge. */
export function elevationAt(heights: Heights, meta: TerrainMeta, lon: number, lat: number): number {
  const clamp = (v: number, max: number) => Math.min(Math.max(v, 0), max);
  const fx = clamp(((lon - meta.west) / (meta.east - meta.west)) * meta.width - 0.5, meta.width - 1);
  const fy = clamp(((meta.north - lat) / (meta.north - meta.south)) * meta.height - 0.5, meta.height - 1);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(x0 + 1, meta.width - 1);
  const y1 = Math.min(y0 + 1, meta.height - 1);
  const tx = fx - x0;
  const ty = fy - y0;
  const at = (x: number, y: number) => heights[y * meta.width + x];
  const top = at(x0, y0) * (1 - tx) + at(x1, y0) * tx;
  const bottom = at(x0, y1) * (1 - tx) + at(x1, y1) * tx;
  return top * (1 - ty) + bottom * ty;
}

/** Height above the lowest point of the map, in drawn kilometers. */
export function reliefKm(elevation: number, meta: TerrainMeta): number {
  return ((elevation - (meta.minElevation ?? 0)) / 1000) * RELIEF_EXAGGERATION;
}

// Elevation in meters to color: pale plains, sage foothills, dark forest, grey tundra, pale summits.
const RAMP: [number, [number, number, number]][] = [
  [1350, [228, 221, 200]],
  [1700, [210, 208, 180]],
  [2100, [158, 176, 142]],
  [2600, [92, 124, 96]],
  [3050, [50, 84, 66]],
  [3450, [112, 124, 108]],
  [3800, [178, 178, 162]],
  [4250, [240, 237, 228]],
];

export function rampColor(elevation: number): [number, number, number] {
  if (elevation <= RAMP[0][0]) return [...RAMP[0][1]];
  for (let i = 1; i < RAMP.length; i++) {
    const [high, to] = RAMP[i];
    if (elevation > high) continue;
    const [low, from] = RAMP[i - 1];
    const t = (elevation - low) / (high - low);
    return [0, 1, 2].map((k) => Math.round(from[k] + (to[k] - from[k]) * t)) as [number, number, number];
  }
  return [...RAMP[RAMP.length - 1][1]];
}

/**
 * One color per cell as RGBA bytes: the elevation color, lit from the north-west.
 * Baked once, so the relief looks the same in both views and costs nothing per frame.
 */
export function shadedColors(heights: Heights, meta: TerrainMeta): Uint8ClampedArray {
  const { width, height } = meta;
  const { widthKm, depthKm } = worldSize(meta);
  const cellEast = (widthKm * 1000) / width;
  const cellNorth = (depthKm * 1000) / height;
  const steepness = 2.2;
  const out = new Uint8ClampedArray(width * height * 4);
  const at = (x: number, y: number) =>
    heights[Math.min(Math.max(y, 0), height - 1) * width + Math.min(Math.max(x, 0), width - 1)];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const slopeEast = ((at(x + 1, y) - at(x - 1, y)) / (2 * cellEast)) * steepness;
      const slopeNorth = ((at(x, y - 1) - at(x, y + 1)) / (2 * cellNorth)) * steepness;
      // Surface normal (-slopeEast, -slopeNorth, 1) against light from the north-west, 45 degrees up.
      const lit = (0.5 * slopeEast - 0.5 * slopeNorth + 0.7071) / Math.hypot(slopeEast, slopeNorth, 1);
      const shade = 0.5 + 0.7 * Math.max(lit, 0);
      const [r, g, b] = rampColor(at(x, y));
      const i = (y * width + x) * 4;
      out[i] = r * shade;
      out[i + 1] = g * shade;
      out[i + 2] = b * shade;
      out[i + 3] = 255;
    }
  }
  return out;
}

/** Reads the hosted file: one unsigned 16-bit height in meters per cell, low byte first. */
export function decodeHeights(buffer: ArrayBuffer, meta: TerrainMeta): Uint16Array {
  const cells = meta.width * meta.height;
  if (buffer.byteLength !== cells * 2) {
    throw new Error(`terrain file holds ${buffer.byteLength} bytes, expected ${cells * 2}`);
  }
  const view = new DataView(buffer);
  const heights = new Uint16Array(cells);
  for (let i = 0; i < cells; i++) heights[i] = view.getUint16(i * 2, true);
  return heights;
}
