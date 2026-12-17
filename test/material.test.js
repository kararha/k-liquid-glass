import { test } from 'node:test';
import assert from 'node:assert/strict';
import { material, sampleFrame, spring } from '../src/index.js';
const keys = [
  { time: 0, width: 0.2 },
  { time: 1, width: 0.8 },
];
test('frame sampling is seekable and independent of preview fps', () => {
  const same = sampleFrame(30, 60, keys);
  assert.equal(sampleFrame(200, 60, keys).width, 0.8);
  assert.deepEqual(same, sampleFrame(15, 30, keys));
  assert.deepEqual(same, { width: 0.5 });
  assert.throws(() => sampleFrame(0, 0, keys));
  assert.throws(() => sampleFrame(0, 60, [...keys].reverse()));
});
test('spring reaches the same state for subdivided time', () => {
  const [p, v] = spring(0, 0, 1, 0.03);
  assert.ok(Math.abs(spring(p, v, 1, 0.04)[0] - spring(0, 0, 1, 0.07)[0]) < 1e-8);
});
test('controls are bounded', () => {
  assert.equal(material({ depth: 9 }).depth, 1);
  assert.equal(material({ pullX: -0.5 }).pullX, -0.5);
  assert.throws(() => material({ shine: NaN }));
  assert.throws(() => material({ foo: 0 }));
});
