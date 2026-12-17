import test from 'node:test';
import assert from 'node:assert/strict';
import { material } from '../src/index.js';
import { recorderPose, recorderGeometry, clockText } from '../src/recorder.js';
test('One closed button opens into two correctly aligned ends', () => {
  const closed = recorderGeometry(720, 540, recorderPose(0));
  assert.deepEqual(closed.stop, closed.mic);
  assert.equal(closed.layers[0].width * 720, closed.layers[0].height * 540);
  const open = recorderGeometry(720, 540, recorderPose(1, 1, 1));
  assert.ok(open.stop[0] > open.clock[0] && open.clock[0] > open.mic[0]);
  assert.equal(open.layers[1].x * 720, open.stop[0]);
  assert.equal(open.layers[0].pulse, 1);
  assert.equal(closed.layers[0].pulse, 0);
});
test('Drag remains independent of label placement', () => {
  const pose = recorderPose(1, 1, 0.4);
  const a = recorderGeometry(720, 540, pose),
    b = recorderGeometry(720, 540, { ...pose, pull: [271, 222, 0, -0.7] });
  assert.deepEqual(a.clock, b.clock);
  assert.deepEqual(a.stop, b.stop);
  assert.deepEqual(a.mic, b.mic);
  assert.notDeepEqual(a.layers[0], b.layers[0]);
});
test('No history required for motion sampling', () => {
  const a = recorderPose(0.575, 18, 0.85);
  recorderPose(0, 0);
  assert.deepEqual(a, recorderPose(0.575, 18, 0.85));
  assert.equal(clockText(-2), '00:00');
  assert.equal(clockText(61.75), '01:01');
  assert.throws(() => clockText(NaN));
  assert.throws(() => recorderPose(Infinity));
  assert.throws(() => recorderGeometry(1, 1, { w: 1, h: 1 }));
});
test('Compatible layers remain valid at both ends and during overshoot', () => {
  for (const step of [0, 0.05, 0.8, 1, 1.15]) {
    for (const layer of recorderGeometry(720, 540, recorderPose(step, 4, 0.4)).layers) {
      assert.deepEqual(material(layer), { ...material(), ...layer });
    }
  }
});
