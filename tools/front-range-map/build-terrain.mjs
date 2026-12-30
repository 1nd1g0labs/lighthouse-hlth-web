#!/usr/bin/env node
// Usage:
//   node build-terrain.mjs fetch <rawDir>
//   node build-terrain.mjs build <rawDir> <repoRoot> [previewPng]
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { readTiff } from './lib/tiff.mjs';
import { downsample2, sampleBilinear, cellCentre, mountainFront, runningMedian, movingAverage } from './lib/grid.mjs';
import { binByLatitude, simplifyToMax, distanceToLineKm } from './lib/lines.mjs';
import { encodePng } from './lib/png.mjs';

const BOUNDS = { west: -105.9, east: -104.4, south: 38.6, north: 40.8 };
const WIDTH = 256;
const HEIGHT = 480;
const BOX = [BOUNDS.west, BOUNDS.south, BOUNDS.east, BOUNDS.north].join(',');
const ELEVATION_FILE = 'elevation-3dep.tif';
const ROADS_FILE = 'i25-tigerweb.geojson';
const MANIFEST_FILE = 'fetch.json';

const SOURCES = [
  {
    file: ELEVATION_FILE,
    url: 'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?'
      + new URLSearchParams({
        bbox: BOX, bboxSR: '4326', imageSR: '4326', size: `${WIDTH * 2},${HEIGHT * 2}`,
        format: 'tiff', pixelType: 'F32', interpolation: 'RSP_BilinearInterpolation',
        compression: 'None', adjustAspectRatio: 'false', f: 'image',
      }),
  },
  {
    file: ROADS_FILE,
    url: 'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer/2/query?'
      + new URLSearchParams({
        where: "NAME='I- 25'", geometry: BOX, geometryType: 'esriGeometryEnvelope', inSR: '4326',
        spatialRel: 'esriSpatialRelIntersects', outFields: 'NAME,RTTYP,MTFCC', outSR: '4326', f: 'geojson',
      }),
  },
];

const CITIES = [
  ['Denver', 39.7392, -104.9903],
  ['Boulder', 40.015, -105.2705],
  ['Fort Collins', 40.5853, -105.0844],
  ['Colorado Springs', 38.8339, -104.8214],
  ['Aurora', 39.7294, -104.8319],
];

async function fetchSources(rawDir) {
  await mkdir(rawDir, { recursive: true });
  const manifest = [];
  for (const { file, url } of SOURCES) {
    const time = new Date().toISOString();
    const response = await fetch(url, {
      headers: { 'User-Agent': 'terrain-build-script' },
      signal: AbortSignal.timeout(180_000),
    });
    if (!response.ok) throw new Error(`${response.status} from ${url}`);
    const body = Buffer.from(await response.arrayBuffer());
    await writeFile(join(rawDir, file), body);
    const entry = { file, url, time, bytes: body.length, sha256: createHash('sha256').update(body).digest('hex') };
    manifest.push(entry);
    console.log(entry);
  }
  await writeFile(join(rawDir, MANIFEST_FILE), JSON.stringify(manifest, null, 2) + '\n');
}

function interstateLine(geojson) {
  if (geojson.exceededTransferLimit || geojson.properties?.exceededTransferLimit) {
    throw new Error('road query was cut off by the transfer limit');
  }
  const points = geojson.features
    .flatMap(({ geometry }) =>
      geometry.type === 'LineString' ? geometry.coordinates : geometry.coordinates.flat())
    .filter(([lon, lat]) =>
      lon >= BOUNDS.west && lon <= BOUNDS.east && lat >= BOUNDS.south && lat <= BOUNDS.north);
  if (!points.length) throw new Error('no I-25 vertices inside the box');
  return simplifyToMax(binByLatitude(points, 0.002), 0.002, 250);
}

function frontLine(grid) {
  // The rise is found over 10 columns, so the line is drawn midway through them, then rounded off.
  const found = runningMedian(mountainFront(grid, { offset: 10, rise: 300 }), 15);
  const columns = movingAverage(found.map((c) => (c === null ? null : c - 5)), 11);
  const points = [];
  for (let row = grid.height - 1; row >= 0; row--) {
    if (columns[row] !== null) points.push(cellCentre(grid, BOUNDS, columns[row], row));
  }
  return {
    line: simplifyToMax(points, 0.002, 200),
    missing: columns.filter((c) => c === null).length,
  };
}

function preview(grid, i25, front) {
  const w = grid.width * 2;
  const h = grid.height * 2;
  const rgb = new Uint8Array(w * h * 3);
  const lonStep = (BOUNDS.east - BOUNDS.west) / w;
  const latStep = (BOUNDS.north - BOUNDS.south) / h;
  const at = (x, y) =>
    sampleBilinear(grid, BOUNDS, BOUNDS.west + (x + 0.5) * lonStep, BOUNDS.north - (y + 0.5) * latStep);
  // Unit vector toward a light in the north west, 45 degrees up (east, north, up).
  const light = [-0.5, 0.5, Math.SQRT1_2];
  for (let y = 0; y < h; y++) {
    const lat = BOUNDS.north - (y + 0.5) * latStep;
    const dx = lonStep * 111320 * Math.cos((lat * Math.PI) / 180);
    const dy = latStep * 110950;
    for (let x = 0; x < w; x++) {
      const east = (2 * (at(x + 1, y) - at(x - 1, y))) / (2 * dx);
      const north = (2 * (at(x, y - 1) - at(x, y + 1))) / (2 * dy);
      const shade = (-east * light[0] - north * light[1] + light[2]) / Math.hypot(east, north, 1);
      rgb.fill(Math.round(40 + 215 * Math.max(0, shade)), (y * w + x) * 3, (y * w + x) * 3 + 3);
    }
  }
  const pixel = ([lon, lat]) => [(lon - BOUNDS.west) / lonStep, (BOUNDS.north - lat) / latStep];
  const square = (cx, cy, size, colour) => {
    const half = Math.floor(size / 2);
    for (let y = cy - half; y <= cy + half; y++) {
      for (let x = cx - half; x <= cx + half; x++) {
        if (x >= 0 && y >= 0 && x < w && y < h) rgb.set(colour, (y * w + x) * 3);
      }
    }
  };
  for (const [line, colour] of [[i25, [220, 30, 30]], [front, [30, 70, 230]]]) {
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = pixel(line[i - 1]);
      const [bx, by] = pixel(line[i]);
      const steps = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))) || 1;
      for (let s = 0; s <= steps; s++) {
        square(Math.round(ax + ((bx - ax) * s) / steps), Math.round(ay + ((by - ay) * s) / steps), 3, colour);
      }
    }
  }
  for (const [, lat, lon] of CITIES) {
    const [x, y] = pixel([lon, lat]);
    square(Math.floor(x), Math.floor(y), 7, [0, 0, 0]);
  }
  return encodePng(w, h, rgb);
}

async function build(rawDir, repoRoot, previewPath) {
  const manifest = JSON.parse(await readFile(join(rawDir, MANIFEST_FILE), 'utf8'));
  const fetched = manifest[0].time.slice(0, 10);

  const source = readTiff(await readFile(join(rawDir, ELEVATION_FILE)));
  if (source.width !== WIDTH * 2 || source.height !== HEIGHT * 2) {
    throw new Error(`unexpected raster size ${source.width} by ${source.height}`);
  }
  for (const [edge, expected] of Object.entries(BOUNDS)) {
    if (!(Math.abs(source.bounds?.[edge] - expected) < 1e-6)) {
      throw new Error(`raster ${edge} edge is ${source.bounds?.[edge]}, expected ${expected}`);
    }
  }
  // A no-data value would silently poison the averages, so stop on anything implausible.
  if (!source.data.every((v) => v > 500 && v < 5000)) throw new Error('elevation out of plausible range');
  const grid = downsample2(source);
  const rounded = Uint16Array.from(grid.data, Math.round);
  const bin = Buffer.alloc(rounded.length * 2);
  rounded.forEach((v, i) => bin.writeUInt16LE(v, i * 2));
  let min = Infinity;
  let max = -Infinity;
  let maxIndex = 0;
  rounded.forEach((v, i) => {
    if (v < min) min = v;
    if (v > max) {
      max = v;
      maxIndex = i;
    }
  });

  const i25 = interstateLine(JSON.parse(await readFile(join(rawDir, ROADS_FILE), 'utf8')));
  const front = frontLine(grid);
  const round4 = (line) => line.map((p) => p.map((v) => Math.round(v * 1e4) / 1e4));
  const lines = {
    i25: round4(i25),
    mountainFront: round4(front.line),
    i25Source: 'U.S. Census Bureau, TIGER/Line',
    mountainFrontRule: 'In each grid row, scanning from the east, find the first cell where the ground about 5 km further west is at least 300 m higher. The line is drawn midway through that 5 km and smoothed along its length.',
    fetched,
  };
  const meta = {
    version: 1, width: WIDTH, height: HEIGHT, ...BOUNDS, minElevation: min, maxElevation: max,
    elevationSource: 'U.S. Geological Survey, 3D Elevation Program', fetched,
  };

  const outputs = [
    ['apps/web/public/front-range/terrain-v1.bin', bin],
    ['apps/web/lib/front-range/terrain-meta.json', JSON.stringify(meta) + '\n'],
    ['apps/web/lib/front-range/lines.json', JSON.stringify(lines) + '\n'],
  ];
  for (const [path, content] of outputs) {
    await mkdir(dirname(join(repoRoot, path)), { recursive: true });
    await writeFile(join(repoRoot, path), content);
  }
  if (previewPath) await writeFile(previewPath, preview(grid, lines.i25, lines.mountainFront));

  const lons = lines.mountainFront.map(([lon]) => lon);
  console.log({
    binBytes: bin.length,
    min,
    max,
    maxAt: cellCentre(grid, BOUNDS, maxIndex % WIDTH, Math.floor(maxIndex / WIDTH)),
    cities: Object.fromEntries(CITIES.map(([name, lat, lon]) => [name, {
      elevation: Math.round(sampleBilinear(grid, BOUNDS, lon, lat)),
      kmToI25: Number(distanceToLineKm([lon, lat], lines.i25).toFixed(2)),
    }])),
    i25Points: lines.i25.length,
    frontPoints: lines.mountainFront.length,
    rowsWithoutFront: front.missing,
    frontLonRange: [Math.min(...lons), Math.max(...lons)],
  });
}

const [command, rawDir, repoRoot, previewPath] = process.argv.slice(2);
if (command === 'fetch' && rawDir) await fetchSources(rawDir);
else if (command === 'build' && rawDir && repoRoot) await build(rawDir, repoRoot, previewPath);
else {
  console.error('Usage: build-terrain.mjs fetch <rawDir> | build <rawDir> <repoRoot> [previewPng]');
  process.exit(1);
}
