// Build self-contained pages for offline testing. Keep the source modules
// dependency-ordered, with imports/exports on a single line.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const dest = (f) => new URL('../dist/' + f + '.html', import.meta.url);
const common = ['../src/material.js', '../src/motion.js', '../src/optics.js', '../src/index.js', 'scene.js'];
mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
function build(name, template, files, test, check) {
  const js = [...common, ...files]
    .map((f) =>
      read(f)
        .replace(/^(import |export \{).*$/gm, '')
        .replace(/^export /gm, ''),
    )
    .join('\n');
  const page = read(template).replace('/*APP*/', () => js);
  writeFileSync(dest(name), page);
  writeFileSync(
    dest(check),
    page.replace('</script>', () => read(test) + '</script>'),
  );
}
build('Lab', 'template.html', ['lab.js'], '../test/browser.js', 'Check');
build(
  'Studio',
  'recorder/template.html',
  ['../src/recorder.js', 'recorder/velvet.js', 'recorder/studio.js'],
  '../test/studio.js',
  'StudioCheck',
);
