import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { readTiff } from '../lib/tiff.mjs';

// Minimal float32 TIFF writer for the round trip: one strip or one tile.
function makeTiff(width, height, values, { le = true, tiled = false, deflate = false, scale, tiepoint } = {}) {
  let pixels = Buffer.alloc(width * height * 4);
  values.forEach((v, i) => (le ? pixels.writeFloatLE(v, i * 4) : pixels.writeFloatBE(v, i * 4)));
  if (deflate) pixels = deflateSync(pixels);
  const u16 = (b, v, o) => (le ? b.writeUInt16LE(v, o) : b.writeUInt16BE(v, o));
  const u32 = (b, v, o) => (le ? b.writeUInt32LE(v, o) : b.writeUInt32BE(v, o));
  const layout = tiled
    ? [[322, width], [323, height], [324, 8], [325, pixels.length]]
    : [[273, 8], [278, height], [279, pixels.length]];
  const tags = [[256, width], [257, height], [258, 32], [259, deflate ? 8 : 1], [277, 1], [339, 3], ...layout]
    .sort((a, b) => a[0] - b[0]);
  const head = Buffer.alloc(8);
  head.write(le ? 'II' : 'MM', 0);
  u16(head, 42, 2);
  // Doubles for the georeference tags sit between the pixels and the directory.
  const doubles = scale ? [...scale, ...tiepoint] : [];
  const extra = Buffer.alloc(doubles.length * 8);
  doubles.forEach((v, i) => (le ? extra.writeDoubleLE(v, i * 8) : extra.writeDoubleBE(v, i * 8)));
  if (scale) tags.push([33550, 8 + pixels.length, 12, 3], [33922, 8 + pixels.length + 24, 12, 6]);
  u32(head, 8 + pixels.length + extra.length, 4);
  const ifd = Buffer.alloc(2 + tags.length * 12 + 4);
  u16(ifd, tags.length, 0);
  tags.forEach(([tag, value, type = 4, count = 1], i) => {
    const o = 2 + i * 12;
    u16(ifd, tag, o);
    u16(ifd, type, o + 2);
    u32(ifd, count, o + 4);
    u32(ifd, value, o + 8);
  });
  return Buffer.concat([head, pixels, extra, ifd]);
}

const values = [1.5, 2, 3, 4000.25, -5, 6];

for (const options of [{}, { le: false }, { tiled: true }, { deflate: true }]) {
  test(`reads a float32 TIFF ${JSON.stringify(options)}`, () => {
    const out = readTiff(makeTiff(3, 2, values, options));
    assert.equal(out.width, 3);
    assert.equal(out.height, 2);
    assert.deepEqual(Array.from(out.data), values);
  });
}

test('reads the GeoTIFF bounds', () => {
  // scale 0.5 by 0.25 degrees, top left corner at -106, 41
  const geo = { scale: [0.5, 0.25, 0], tiepoint: [0, 0, 0, -106, 41, 0] };
  assert.deepEqual(readTiff(makeTiff(3, 2, values, geo)).bounds, { west: -106, east: -104.5, south: 40.5, north: 41 });
});

test('rejects a file that is not a TIFF', () => {
  assert.throws(() => readTiff(Buffer.from('{"error":1}')), /not a TIFF/);
});
