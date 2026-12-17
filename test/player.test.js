import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recorderFrame, recorderOptions, recorderDefaults, backdrops, presets } from '../src/player.js';
import { makeExport } from '../demo/recorder/export.js';

const bundle = {
  license: 'Example license',
  runtime: 'function createRecorder() {}',
  react: 'export default function GlassRecorder() {}',
};
test('preset edits are independent and numeric controls stay within their supported range', () => {
  for (const preset of presets)
    for (const backdrop of backdrops) {
      const options = recorderOptions({ ...preset, backdrop, loop: false, startFrame: 240 });
      assert.equal(options.startFrame, 239);
      assert.equal(options.backdrop, backdrop);
      assert.equal(options.loop, false);
      assert.equal(options.ior, preset.ior);
      options.depth = 0;
      assert.ok(preset.depth > 0);
    }
  assert.equal(recorderDefaults.loop, true);
  for (const invalid of [
    { speed: 0 },
    { speed: NaN },
    { startFrame: Infinity },
    { depth: -0.1 },
    { ior: 2.41 },
    { autoPlay: 'false' },
    { backdrop: 'https://example.org/file.png' },
  ]) {
    assert.throws(() => recorderOptions(invalid));
  }
});
test('every prompt contains the exact selected source, animation settings, license and usage', () => {
  const options = recorderOptions({
    autoPlay: false,
    inner: false,
    speed: 1.5,
    startFrame: 130,
    backdrop: 'grid',
  });
  for (const kind of ['react', 'js', 'html']) {
    const out = makeExport(kind, options, bundle);
    assert.ok(out.prompt.includes(out.source.trimEnd()));
    assert.ok(out.prompt.includes(out.usage));
    assert.ok(out.prompt.includes(out.file));
    assert.ok(out.source.includes(JSON.stringify(options, null, 2)));
    assert.ok(out.source.includes(bundle.runtime));
    assert.ok(out.source.includes(bundle.license));
    assert.equal(Boolean(out.install), kind === 'react');
    if (kind === 'react') assert.match(out.usage, /inner=\{false\}/);
    if (kind === 'html') assert.equal(out.source.match(/<\/script>/g).length, 1);
  }
});
test('a local image only appears in the full file, never in the example usage', () => {
  const backdrop = 'data:image/png;base64,AAA=';
  const data = makeExport('react', recorderOptions({ backdrop }), bundle);
  assert.ok(data.source.includes(backdrop));
  assert.ok(!data.usage.includes(backdrop));
});

test('an early callback never rewinds the selected pose or speed change', () => {
  assert.equal(recorderFrame(134, -2, 1.5, true), 134);
  assert.equal(recorderFrame(134, 0, 1.5, true), 134);
  assert.equal(recorderFrame(134, 1000, 1.5, true), 224);
  assert.equal(recorderFrame(234, 100, 1, true), 0);
  assert.equal(recorderFrame(234, 100, 1, false), 239);
});
