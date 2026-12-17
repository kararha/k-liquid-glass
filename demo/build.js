// Build self-contained pages for offline testing. Keep the source modules
// dependency-ordered, with imports/exports on a single line.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { relative, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const dest = (f) => new URL('../dist/' + f + '.html', import.meta.url);
const common = [
  '../src/material.js',
  '../src/motion.js',
  '../src/optics.js',
  '../src/environment.js',
  '../src/index.js',
  '../src/scene.js',
];
mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
const component = ['../src/recorder.js', '../src/velvet.js', '../src/iris.js', '../src/player.js'];
function bundle(files) {
  return [...common, ...files]
    .map((f) =>
      read(f)
        .replace(/^(import |export \{).*$/gm, '')
        .replace(/^export /gm, ''),
    )
    .join('\n');
}
// Only embed source that belongs to the component. This also keeps the
// generated files independent of the studio, its file paths and any uploads.
const runtime = bundle(component);
const source = {
  ui: read('../src/ui.js').replace(/^export /gm, ''),
  runtime,
  react: read('recorder/react.js'),
  license: read('../LICENSE'),
};
// Preserve imports and exports in the generated React wrapper's template literal.
const uiExport = read('recorder/ui-export.js').replace(
  'export function widgetExport',
  'function widgetExport',
);
const exportBundle = 'const recorderBundle = ' + JSON.stringify(source).replaceAll('<', '\\u003c') + ';\n';
function build(name, template, files, test, check) {
  const js = (name === 'Studio' ? exportBundle + uiExport + '\n' : '') + bundle(files);
  // A classic bundle also works when a template is opened directly over file://.
  // The portable HTML and test pages still embed their entire runtime.
  const runtime = new URL('../dist/' + name + '.js', import.meta.url);
  const from = dirname(fileURLToPath(new URL(template, import.meta.url)));
  const src = relative(from, fileURLToPath(runtime)).split(sep).join('/');
  const source = read(template);
  const entry = /<!-- demo-entry -->[\s\S]*?<!-- end-demo-entry -->/;
  if (!source.match(entry)?.[0].includes('src="' + src + '"'))
    throw Error('Invalid demo entry in ' + template + '. Expected ' + src);
  const inline = (code) => source.replace(entry, () => '<script type="module">\n' + code + '\n</script>');
  writeFileSync(runtime, "(() => {\n'use strict';\n" + js + '\n})();\n');
  writeFileSync(dest(name), inline(js));
  writeFileSync(dest(check), inline(js + '\n' + read(test)));
}
build('Lab', 'template.html', ['lab.js'], '../test/browser.js', 'Check');
build(
  'Studio',
  'recorder/template.html',
  [
    ...component,
    '../src/switch-optics.js',
    '../src/ui.js',
    '../src/type.js',
    '../src/scenes.js',
    '../src/controls.js',
    'recorder/export.js',
    'recorder/studio.js',
    'recorder/library.js',
  ],
  '../test/studio.js',
  'StudioCheck',
);
