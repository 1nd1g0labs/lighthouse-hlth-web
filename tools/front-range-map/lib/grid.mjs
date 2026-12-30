// Grids are {width, height, data}, row-major, row 0 north, column 0 west.
// Bounds are {west, east, south, north} in degrees; values sit at cell centres.

export function downsample2({ width, height, data }) {
  const w = width / 2;
  const h = height / 2;
  const out = new Float32Array(w * h);
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const i = 2 * r * width + 2 * c;
      out[r * w + c] = (data[i] + data[i + 1] + data[i + width] + data[i + width + 1]) / 4;
    }
  }
  return { width: w, height: h, data: out };
}

export function cellCentre({ width, height }, { west, east, south, north }, column, row) {
  return [
    west + ((column + 0.5) * (east - west)) / width,
    north - ((row + 0.5) * (north - south)) / height,
  ];
}

export function sampleBilinear({ width, height, data }, { west, east, south, north }, lon, lat) {
  const clamp = (v, max) => Math.min(Math.max(v, 0), max);
  const x = clamp(((lon - west) / (east - west)) * width - 0.5, width - 1);
  const y = clamp(((north - lat) / (north - south)) * height - 0.5, height - 1);
  const c0 = Math.floor(x);
  const r0 = Math.floor(y);
  const c1 = Math.min(c0 + 1, width - 1);
  const r1 = Math.min(r0 + 1, height - 1);
  const fx = x - c0;
  const fy = y - r0;
  const top = data[r0 * width + c0] * (1 - fx) + data[r0 * width + c1] * fx;
  const bottom = data[r1 * width + c0] * (1 - fx) + data[r1 * width + c1] * fx;
  return top * (1 - fy) + bottom * fy;
}

// Per row: the first column, scanning from the east, where the ground `offset`
// columns further west is at least `rise` metres higher. null where there is none.
export function mountainFront({ width, height, data }, { offset, rise }) {
  return Array.from({ length: height }, (_, r) => {
    for (let c = width - 1; c >= offset; c--) {
      if (data[r * width + c - offset] - data[r * width + c] >= rise) return c;
    }
    return null;
  });
}

export function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// Median over a centred window. Gaps (null) stay gaps and are left out of windows.
export function runningMedian(values, window) {
  const half = Math.floor(window / 2);
  return values.map((value, i) =>
    value === null
      ? null
      : median(values.slice(Math.max(0, i - half), i + half + 1).filter((v) => v !== null)));
}

// Mean over a centred window. Gaps (null) stay gaps and are left out of windows.
export function movingAverage(values, window) {
  const half = Math.floor(window / 2);
  return values.map((value, i) => {
    if (value === null) return null;
    const near = values.slice(Math.max(0, i - half), i + half + 1).filter((v) => v !== null);
    return near.reduce((sum, v) => sum + v, 0) / near.length;
  });
}
