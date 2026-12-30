// Minimal reader for single band float32 TIFF: either byte order, strips or tiles,
// uncompressed or Deflate, no predictor.
import { inflateSync } from 'node:zlib';

const TYPE_BYTES = { 3: 2, 4: 4 };

export function readTiff(buffer) {
  const order = buffer.toString('latin1', 0, 2);
  if (order !== 'II' && order !== 'MM') throw new Error('not a TIFF file');
  const le = order === 'II';
  const u16 = (o) => (le ? buffer.readUInt16LE(o) : buffer.readUInt16BE(o));
  const u32 = (o) => (le ? buffer.readUInt32LE(o) : buffer.readUInt32BE(o));
  if (u16(2) !== 42) throw new Error('not a TIFF file (BigTIFF is not supported)');

  const tags = new Map();
  const ifd = u32(4);
  const f64 = (o) => (le ? buffer.readDoubleLE(o) : buffer.readDoubleBE(o));
  const doubles = new Map();
  for (let i = 0; i < u16(ifd); i++) {
    const entry = ifd + 2 + i * 12;
    const size = TYPE_BYTES[u16(entry + 2)];
    const count = u32(entry + 4);
    if (u16(entry + 2) === 12) {
      const at = u32(entry + 8);
      doubles.set(u16(entry), Array.from({ length: count }, (_, k) => f64(at + k * 8)));
    }
    if (!size) continue;
    const start = count * size <= 4 ? entry + 8 : u32(entry + 8);
    const values = Array.from({ length: count }, (_, k) =>
      size === 2 ? u16(start + k * 2) : u32(start + k * 4));
    tags.set(u16(entry), values);
  }
  const one = (tag, fallback) => tags.get(tag)?.[0] ?? fallback;

  const width = one(256);
  const height = one(257);
  const compression = one(259, 1);
  if (one(258) !== 32 || one(339) !== 3 || one(277, 1) !== 1) {
    throw new Error('expected one band of float32');
  }
  if (![1, 8, 32946].includes(compression) || one(317, 1) !== 1) {
    throw new Error(`unsupported compression ${compression} or predictor`);
  }

  const tiled = tags.has(324);
  const offsets = tags.get(tiled ? 324 : 273);
  const counts = tags.get(tiled ? 325 : 279);
  const blockWidth = tiled ? one(322) : width;
  const blockHeight = tiled ? one(323) : one(278, height);
  const across = Math.ceil(width / blockWidth);

  const data = new Float32Array(width * height);
  offsets.forEach((offset, index) => {
    let block = buffer.subarray(offset, offset + counts[index]);
    if (compression !== 1) block = inflateSync(block);
    const x0 = (index % across) * blockWidth;
    const y0 = Math.floor(index / across) * blockHeight;
    for (let y = 0; y < blockHeight && y0 + y < height; y++) {
      for (let x = 0; x < blockWidth && x0 + x < width; x++) {
        const at = (y * blockWidth + x) * 4;
        data[(y0 + y) * width + x0 + x] = le ? block.readFloatLE(at) : block.readFloatBE(at);
      }
    }
  });
  // GeoTIFF: pixel scale (33550) and the position of the top left corner (33922).
  const scale = doubles.get(33550);
  const tie = doubles.get(33922);
  const bounds = scale && tie && {
    west: tie[3],
    east: tie[3] + width * scale[0],
    south: tie[4] - height * scale[1],
    north: tie[4],
  };
  return { width, height, data, bounds };
}
