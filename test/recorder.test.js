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
test('a release can travel across the shell without disturbing ink or the inner lens', () => {
  const p = recorderPose(1, 5, 0.5);
  const rest = recorderGeometry(720, 540, p);
  const released = recorderGeometry(720, 540, {
    ...p,
    wave: 0.85,
    waveAge: 0.25,
    waveX: 0.25,
    waveY: 0.4,
    lens: { wave: 0 },
  });
  assert.equal(released.layers[0].wave, 0.85);
  assert.equal(released.layers[1].wave, 0);
  assert.equal(released.layers[0].waveAge, 0.25);
  assert.equal(released.layers[0].waveX, 0.25);
  assert.equal(released.layers[0].waveY, 0.4);
  for (const k of ['mic', 'stop', 'clock']) assert.deepEqual(released[k], rest[k]);
});
test('both layers inherit motion, each lens can override it without moving the ink', () => {
  const p = recorderPose(0.82, 1.3, 0.48);
  const still = recorderGeometry(720, 540, p);
  const moving = recorderGeometry(720, 540, {
    ...p,
    velocityX: -0.8,
    velocityY: 0.5,
    response: 0.9,
    shell: { ior: 1.47, thickness: 0.7 },
    lens: { response: 0, thickness: 0.28 },
  });
  for (const label of ['mic', 'clock', 'stop']) assert.deepEqual(moving[label], still[label]);
  const [shell, lens] = moving.layers.map(material);
  assert.equal(shell.ior, 1.47);
  assert.equal(shell.thickness, 0.7);
  assert.equal(lens.thickness, 0.28);
  assert.equal(shell.response, 0.9);
  assert.equal(lens.response, 0);
  for (const layer of [shell, lens]) {
    assert.equal(layer.velocityX, -0.8);
    assert.equal(layer.velocityY, 0.5);
  }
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
