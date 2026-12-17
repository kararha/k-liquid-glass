// Inline our modules so the lab runs locally, including from a file URL.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const src = ['../src/material.js', '../src/motion.js', '../src/optics.js', '../src/index.js', 'scene.js', 'lab.js']
  .map((f) =>
    read(f)
      .replace(/^(import |export \{).*$/gm, '')
      .replace(/^export /gm, ''),
  )
  .join('\n');
mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
const lab = read('template.html').replace('/*APP*/', () => src);
writeFileSync(new URL('../dist/Lab.html', import.meta.url), lab);
const tested = lab.replace('</script>', () => read('../test/browser.js') + '</script>');
writeFileSync(new URL('../dist/Check.html', import.meta.url), tested);
