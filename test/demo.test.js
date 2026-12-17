import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { Script } from 'node:vm';

test('a clean demo build wires both templates and keeps portable pages self-contained', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'glass-demo-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const path of ['src', 'demo', 'test', 'package.json', 'LICENSE']) {
    cpSync(new URL('../' + path, import.meta.url), join(root, path), { recursive: true });
  }
  execFileSync(process.execPath, ['demo/build.js'], { cwd: root });
  for (const [folder, name] of [
    ['demo', 'Lab'],
    ['demo/recorder', 'Studio'],
  ]) {
    const template = join(root, folder, 'template.html');
    const html = readFileSync(template, 'utf8');
    const src = html.match(/<script\s+src="([^"]+)"/)?.[1];
    assert.ok(src, name + ' template must load its runtime');
    const path = resolve(dirname(template), src);
    assert.equal(path, join(root, 'dist', name + '.js'));
    const js = readFileSync(path, 'utf8');
    new Script(js);
    if (name === 'Studio') {
      assert.match(
        js,
        /import \{ createElement, forwardRef, useEffect, useRef, useImperativeHandle \} from 'react'/,
      );
      assert.ok(js.includes('export default ${component};'));
    }
    assert.match(js, /\('play'\)\.onclick/);
    const standalone = readFileSync(join(root, 'dist', name + '.html'), 'utf8');
    assert.doesNotMatch(standalone, /<script\s+src=|build-help|\/\*APP\*\//);
    assert.match(standalone, /\('play'\)\.onclick/);
  }
});
