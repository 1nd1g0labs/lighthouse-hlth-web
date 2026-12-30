// Lines are arrays of [lon, lat].
import { median } from './grid.mjs';

export function binByLatitude(points, step) {
  const bins = new Map();
  for (const [lon, lat] of points) {
    const key = Math.floor(lat / step);
    if (!bins.has(key)) bins.set(key, { lons: [], lats: [] });
    bins.get(key).lons.push(lon);
    bins.get(key).lats.push(lat);
  }
  return [...bins.keys()]
    .sort((a, b) => a - b)
    .map((key) => [median(bins.get(key).lons), median(bins.get(key).lats)]);
}

function segmentDistance([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const length = dx * dx + dy * dy;
  const t = length ? Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / length)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

export function douglasPeucker(points, tolerance) {
  if (points.length <= 2) return points.slice();
  const first = points[0];
  const last = points[points.length - 1];
  let worst = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const d = segmentDistance(points[i], first, last);
    if (d > worst) {
      worst = d;
      index = i;
    }
  }
  if (worst <= tolerance) return [first, last];
  return [
    ...douglasPeucker(points.slice(0, index + 1), tolerance).slice(0, -1),
    ...douglasPeucker(points.slice(index), tolerance),
  ];
}

export function simplifyToMax(points, tolerance, maxPoints) {
  let t = tolerance;
  let out = douglasPeucker(points, t);
  while (out.length > maxPoints) {
    t *= 1.25;
    out = douglasPeucker(points, t);
  }
  return out;
}

export function distanceToLineKm([lon, lat], line) {
  const kx = 111.32 * Math.cos((lat * Math.PI) / 180);
  const ky = 110.95;
  const project = ([x, y]) => [(x - lon) * kx, (y - lat) * ky];
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    best = Math.min(best, segmentDistance([0, 0], project(line[i - 1]), project(line[i])));
  }
  return best;
}
