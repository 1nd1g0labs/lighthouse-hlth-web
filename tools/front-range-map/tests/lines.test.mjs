import { test } from 'node:test';
import assert from 'node:assert/strict';
import { binByLatitude, douglasPeucker, simplifyToMax, distanceToLineKm } from '../lib/lines.mjs';

test('binByLatitude takes the median longitude and orders south to north', () => {
  const out = binByLatitude([[3, 1.0001], [1, 1.0002], [2, 1.0003], [9, 0.5]], 0.002);
  assert.equal(out.length, 2);
  assert.equal(out[0][0], 9);
  assert.equal(out[1][0], 2);
  assert.ok(out[0][1] < out[1][1]);
});

test('douglasPeucker drops near collinear points and keeps the corner', () => {
  const line = [[0, 0], [1, 0.001], [2, 0], [3, 1], [4, 2]];
  assert.deepEqual(douglasPeucker(line, 0.01), [[0, 0], [2, 0], [4, 2]]);
});

test('simplifyToMax raises the tolerance until the line fits', () => {
  const zigzag = Array.from({ length: 50 }, (_, i) => [i, i % 2 ? 0.01 : 0]);
  assert.ok(simplifyToMax(zigzag, 0.001, 10).length <= 10);
});

test('distanceToLineKm measures to a segment, not only to vertices', () => {
  const d = distanceToLineKm([0, 0.01], [[-1, 0], [1, 0]]);
  assert.ok(Math.abs(d - 1.11) < 0.02);
});
