import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import { glassCatalog } from '../src/controls.js';
import { widgetExport } from '../demo/recorder/ui-export.js';

const bundle = {
  license: readFileSync(new URL('../LICENSE', import.meta.url), 'utf8'),
  ui: readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8').replace(/^export /gm, ''),
};
test('each control has one route and one React name', () => {
  const ids = glassCatalog.map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(glassCatalog.map((item) => item.name.replaceAll(' ', ''))).size, ids.length);
  for (const item of glassCatalog) {
    assert.match(item.id, /^[a-z-]+$/);
    assert.match(item.name.replaceAll(' ', ''), /^[A-Z][a-zA-Z]+$/);
    assert.ok(
      ['Components', 'Animations', 'Text Animations', 'Transitions', 'Scroll Animations'].includes(
        item.group,
      ),
    );
  }
});
test('portable exports preserve their selected controls and contain no Studio dependencies', () => {
  for (const item of glassCatalog)
    for (const format of ['react', 'js', 'html']) {
      const props = { ...item.defaults, speed: 1.5 };
      const { source, usage, prompt, file } = widgetExport(format, item, props, bundle, {
        [item.scene]: '#333',
        night: '#113',
        day: '#eee',
      });
      assert.ok(source.includes(item.render.toString()));
      assert.ok(source.includes('"speed": 1.5'));
      assert.ok(source.includes(bundle.license.trim()));
      assert.ok(prompt.includes(file) && prompt.includes(usage) && prompt.includes(source.trim()));
      assert.doesNotMatch(source, /recorderBundle|createRecorder\(|\.\.\/src\//);
      if (format === 'js') new Script(source.replace('export default function', 'function'));
      if (format === 'html') assert.equal(source.match(/<\/script>/g).length, 1);
    }
});
test('HTML labels cannot close the source script or add Markdown fences', () => {
  const button = glassCatalog.find((item) => item.id === 'button');
  const data = { label: '</script><img>\n```' };
  const { source, prompt } = widgetExport('html', button, data, bundle, { pearl: 'white' });
  assert.doesNotMatch(source, /<img>/);
  assert.equal(source.match(/<\/script>/g).length, 1);
  assert.equal(prompt.match(/```/g).length, 4);
});
