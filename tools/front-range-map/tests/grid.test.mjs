import { test } from 'node:test';
import assert from 'node:assert/strict';
import { downsample2, sampleBilinear, mountainFront, runningMedian, cellCentre, movingAverage } from '../lib/grid.mjs';

test('downsample2 averages 2 by 2 blocks', () => {
  const data = Float32Array.from([1, 3, 10, 10, 5, 7, 10, 10]);
  const out = downsample2({ width: 4, height: 2, data });
  assert.equal(out.width, 2);
  assert.equal(out.height, 1);
  assert.deepEqual(Array.from(out.data), [4, 10]);
});

const bounds = { west: 0, east: 2, south: 0, north: 2 };
const grid = { width: 2, height: 2, data: Float32Array.from([10, 20, 30, 40]) };

test('cellCentre puts row 0 north and column 0 west', () => {
  assert.deepEqual(cellCentre(grid, bounds, 0, 0), [0.5, 1.5]);
});

test('sampleBilinear at a cell centre', () => {
  assert.equal(sampleBilinear(grid, bounds, 0.5, 1.5), 10);
  assert.equal(sampleBilinear(grid, bounds, 1.5, 0.5), 40);
});

test('sampleBilinear midway between two cells', () => {
  assert.equal(sampleBilinear(grid, bounds, 1, 1.5), 15);
  assert.equal(sampleBilinear(grid, bounds, 0.5, 1), 20);
});

test('mountainFront finds the first rise scanning from the east', () => {
  const width = 30;
  const data = new Float32Array(width * 2).fill(1500);
  for (let c = 0; c <= 12; c++) data[c] = 2000;
  const front = mountainFront({ width, height: 2, data }, { offset: 10, rise: 300 });
  // row 0: column 22 is the first (from the east) with column 12 high; row 1 is flat
  assert.deepEqual(front, [22, null]);
});

test('runningMedian removes a spike and keeps gaps', () => {
  assert.deepEqual(runningMedian([5, 5, 50, 5, null], 3), [5, 5, 5, 27.5, null]);
});

test('a moving average rounds off a step and leaves gaps as gaps', () => {
  assert.deepEqual(movingAverage([0, 0, 0, 9, 9, 9], 3), [0, 0, 3, 6, 9, 9]);
  assert.deepEqual(movingAverage([4, null, 8], 3), [4, null, 8]);
});
