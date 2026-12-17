import { test } from 'node:test';
import assert from 'node:assert/strict';
import { material, sampleFrame, spring } from '../src/index.js';
const keys = [
  { time: 0, width: 0.2 },
  { time: 1, width: 0.8 },
];
test('lighting uses bounded gains and free rotation', () => {
  const m = material({ envMix: 3, envAngle: -Math.PI, caustics: -2, adaptive: 2 });
  assert.equal(m.envMix, 1);
  assert.equal(m.envAngle, -Math.PI);
  assert.equal(m.caustics, 0);
  assert.equal(m.adaptive, 1);
  assert.equal(material().inkContrast, 0);
  assert.equal(material({ inkContrast: 5 }).inkContrast, 1);
  assert.throws(() => material({ envAngle: NaN }), TypeError);
});
test('wave age clamps at one second and can be sampled in either direction', () => {
  const wave = (age) => material({ wave: 1.5, waveAge: age, waveX: -0.1, waveY: 1.3 });
  const at = wave(0.3);
  assert.equal(wave(-0.4).waveAge, 0);
  assert.equal(wave(4).waveAge, 1);
  assert.deepEqual(at, wave(0.3));
  assert.equal(at.wave, 1);
  assert.equal(at.waveX, -0.1);
  assert.equal(at.waveY, 1.3);
  assert.throws(() => wave(Infinity), TypeError);
});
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
test('index of refraction uses physical units and motion inputs stay signed', () => {
  const m = material({ thickness: -1, ior: 1.52, reflection: 2, response: 0.4, velocityX: -2, velocityY: 2 });
  assert.equal(m.thickness, 0);
  assert.equal(m.ior, 1.52);
  assert.equal(m.reflection, 1);
  assert.equal(m.response, 0.4);
  assert.equal(m.velocityX, -1);
  assert.equal(m.velocityY, 1);
  assert.equal(material({ ior: 0.5 }).ior, 1);
  assert.equal(material({ ior: 9 }).ior, 2.4);
  for (const key of ['ior', 'thickness', 'reflection', 'response', 'velocityX', 'velocityY'])
    assert.throws(() => material({ [key]: Infinity }), TypeError);
});
test('a keyed velocity and thickness produce the same material at matching times', () => {
  const motion = [
    { time: 0, velocityX: -1, thickness: 0.45 },
    { time: 1, velocityX: 0.3, thickness: 0.73 },
  ];
  const at = (frame, fps) => material(sampleFrame(frame, fps, motion));
  assert.deepEqual(at(8, 30), at(16, 60));
  assert.ok(at(8, 30).velocityX < 0);
});
