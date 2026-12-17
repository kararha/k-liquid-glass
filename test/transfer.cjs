// Optional end-to-end check. Run after npm run demo with Playwright and Chrome.
// Every project starts empty, with no imports from the repository.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'recorder-'));
console.log('Projects', scratch);
const file = (name, body) => fs.writeFileSync(path.join(scratch, name), body);
const stage = '[data-glass="recorder"]';
const errors = [];
let browser;
async function newPage(options = {}) {
  const page = await browser.newPage({ viewport: { width: 1340, height: 880 }, ...options });
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message.slice(0, 225));
  });
  return page;
}
async function seek(page, frame) {
  await page.locator('#frame').evaluate((el, n) => {
    el.value = n;
    el.dispatchEvent(new Event('input'));
  }, frame);
}
// Capture the frame number and both buffers in one JS task, including during real playback.
async function capture(page) {
  const [frame, glass, ink] = await page.evaluate(() => {
    const read = (name) => document.querySelector('[data-glass="' + name + '"]').toDataURL();
    return [+document.querySelector('[data-glass="recorder"]').dataset.frame, read('surface'), read('ink')];
  });
  const digest = (data) => createHash('sha256').update(data).digest('hex');
  return { frame, glass: digest(glass), ink: digest(ink) };
}
async function collect(studio) {
  const local = pathToFileURL(path.resolve(__dirname, '../dist/Studio.html')).href;
  await studio.goto(local + '#recorder');
  await studio.waitForSelector(stage + '[data-renderer="webgl2"]');
  await studio.click('#skins button:nth-child(2)');
  for (const [label, n] of [
    ['Refraction', 74],
    ['Frost', 33],
    ['Thickness', 89],
  ]) {
    await studio.getByLabel(label, { exact: true }).evaluate((el, n) => {
      el.value = n;
      el.dispatchEvent(new Event('input'));
    }, n);
  }
  await studio.click('#playback summary');
  await studio.selectOption('#speed', '1.5');
  await studio.click('#playback summary');
  await studio.click('details:has(#rig) summary');
  await studio.click('#rig');
  await studio.click('details:has(#rig) summary');
  await seek(studio, 134);
  await studio.click('#play');
  await studio.waitForFunction(() => document.querySelector('#frame').value !== '134');
  await studio.click('#play');
  await seek(studio, 134);
  const read = async (key) => {
    await studio.click('#ai');
    await studio.click('#aiMenu [data-copy="' + key + '"]');
    await studio.waitForFunction(
      () =>
        !document.querySelector('#toast').hidden &&
        document.querySelector('#toast').textContent.endsWith('copied'),
    );
    const content = await studio.evaluate(() => navigator.clipboard.readText());
    await studio.evaluate(() => (document.querySelector('#toast').hidden = true));
    return content;
  };
  const react = await read('source'),
    usage = await read('usage'),
    prompt = await read('prompt');
  assert.equal(await read('install'), 'npm install react react-dom');
  assert.match(react, /export default GlassRecorder/);
  assert.match(usage, /depth=\{0.74\}/);
  assert.match(usage, /rig=\{false\}/);
  assert.match(usage, /speed=\{1.5\}/);
  assert.match(usage, /startFrame=\{134\}/);
  assert.doesNotMatch(react, /\.\.\/src\/|\.\/src\/|getUserMedia/);
  file('Prompt.md', prompt);
  console.log('Clipboard', react.length, usage.length, prompt.length);
  await studio.click('#code');
  await studio.click('#formats button:nth-child(2)');
  const js = await read('source'),
    main = await read('usage');
  await studio.click('#formats button:nth-child(3)');
  const html = await read('source');
  assert.match(html, /<!doctype html>/);
  const download = studio.waitForEvent('download');
  await studio.click('#download');
  assert.equal(fs.readFileSync(await (await download).path(), 'utf8'), html);
  await studio.click('#preview');
  file('recorder.html', html);
  fs.mkdirSync(path.join(scratch, 'JavaScript'));
  file('JavaScript/glass-recorder.js', js);
  file('JavaScript/main.js', main);
  file(
    'JavaScript/index.html',
    '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>Recorder</title><body style="margin:0 auto;max-width:780px"><script type="module" src="./main.js"></script></body></html>',
  );
  return { react, usage, prompt };
}
function reactProject(dir, src, app) {
  const root = path.join(scratch, dir);
  fs.mkdirSync(root);
  file(
    dir + '/package.json',
    JSON.stringify(
      {
        name: dir.toLowerCase(),
        private: true,
        type: 'module',
        scripts: { dev: 'vite', build: 'vite build --base=./' },
        dependencies: { react: '19.2.5', 'react-dom': '19.2.5' },
        devDependencies: { vite: '6.4.5' },
      },
      null,
      2,
    ),
  );
  file(dir + '/GlassRecorder.jsx', src);
  file(dir + '/App.jsx', app);
  file(
    dir + '/index.html',
    '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>Recorder</title><body style="margin:0;background:#f5f5f7;display:grid;place-items:center;min-height:100svh"><div id="root" style="width:min(94vw,780px)"></div><script type="module" src="./main.jsx"></script></body></html>',
  );
  file(
    dir + '/main.jsx',
    "import React from 'react';\nimport {createRoot} from 'react-dom/client';\nimport App from './App.jsx';\nconst root=createRoot(document.getElementById('root'));\nroot.render(<React.StrictMode><App /></React.StrictMode>);\n",
  );
  const npm = (args) => execFileSync('npm', args, { cwd: root, stdio: 'pipe' });
  try {
    npm(['install', '--ignore-scripts', '--no-audit', '--no-fund', '--prefer-offline']);
    npm(['run', 'build']);
    console.log(dir, 'build passed');
  } catch (e) {
    console.error(e.stderr?.toString().slice(0, 500));
    throw e;
  }
}
function fromPrompt(markdown) {
  // Use only the prompt. The included defaults must work with no prop overrides.
  const source = markdown.match(/File: GlassRecorder\.jsx\n```jsx\n([\s\S]+?)\n```/);
  assert.ok(source, 'missing component file');
  assert.match(markdown, /npm install react react-dom/);
  reactProject(
    'React-Prompt',
    source[1],
    "import React from 'react';\nimport GlassRecorder from './GlassRecorder.jsx';\n\nexport default function App() {\n  return <GlassRecorder />;\n}\n",
  );
}
async function serve() {
  const server = require('node:http').createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const name = path.resolve(scratch, '.' + url.pathname);
    const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(name)];
    if (!name.startsWith(scratch + path.sep) || !type || !fs.existsSync(name)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': type + ';charset=utf-8' });
    fs.createReadStream(name).pipe(res);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return server;
}
async function compare(studio, name, url) {
  const p = await newPage();
  try {
    await p.goto(url);
    await p.waitForSelector(stage + '[data-playing="true"][data-renderer="webgl2"]');
    const first = await capture(p);
    await p.waitForFunction(
      (frame) => +document.querySelector('[data-glass=recorder]').dataset.frame !== frame,
      first.frame,
    );
    const second = await capture(p);
    assert.notEqual(first.frame, second.frame);
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.waitForSelector(stage + '[data-playing="false"]');
    for (const actual of [first, second]) {
      await seek(studio, actual.frame);
      const expected = await capture(studio);
      assert.deepEqual(actual, expected, name + ' motion mismatch at ' + actual.frame);
    }
    await p.reload();
    const el = p.locator(stage);
    await p.waitForSelector(stage + '[data-playing="false"]');
    assert.equal(await el.count(), 1, 'duplicate surface');
    const still = await capture(p);
    assert.equal(still.frame, 134, 'selected starting frame');
    await seek(studio, 134);
    assert.deepEqual(still, await capture(studio), name + ' initial pose');
    await p.screenshot({ path: path.join(scratch, name + '.png') });
    await p.setViewportSize({ width: 375, height: 740 });
    assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth), 'horizontal overflow');
    await el.press('Space');
    await p.waitForSelector(stage + '[aria-expanded=false]');
    await el.click();
    await p.waitForSelector(stage + '[aria-expanded=true]');
    const box = await el.boundingBox();
    const before = await capture(p);
    await p.mouse.move(box.x + box.width * 0.33, box.y + box.height * 0.35);
    await p.mouse.down();
    await p.mouse.move(box.x + box.width * 0.57, box.y + box.height * 0.2, { steps: 3 });
    await p.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
    assert.notEqual((await capture(p)).glass, before.glass, 'drag did not deform the shell');
    await p.mouse.up();
    console.log(
      name,
      'matched glass and ink at frames',
      first.frame,
      second.frame,
      134,
      'and passed autoplay, reduced motion, resize, Space, click and drag',
    );
  } finally {
    await p.close();
  }
}
async function edgeCases() {
  const p = await newPage({ viewport: { width: 390, height: 844 } });
  // Mimic a browser that disallows clipboard access and lacks WebGL2.
  await p.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : original.call(this, type, ...args);
    };
  });
  try {
    await p.goto(pathToFileURL(path.resolve(__dirname, '../demo/recorder/template.html')).href + '#recorder');
    await p.waitForSelector(stage + '[data-renderer="css"]');
    await p.click('#play');
    await p.waitForFunction(() => document.querySelector('#frame').value !== '90');
    await p.click('#play');
    await p.click('#fullscreen');
    await p.waitForSelector('#viewer.full');
    await p.keyboard.press('Escape');
    await p.waitForSelector('#viewer.full', { state: 'detached' });
    await p.click('#ai');
    await p.click('[data-copy=prompt]:visible');
    await p.waitForSelector('#manual textarea');
    const contents = await p.inputValue('#manual textarea');
    assert.match(contents, /export default GlassRecorder/);
    assert.equal(
      await p.locator('#manual textarea').evaluate((el) => el.selectionEnd - el.selectionStart),
      contents.length,
    );
    await p.click('#close');
    const image = await p
      .locator('#choices canvas')
      .first()
      .evaluate((c) => c.toDataURL().split(',')[1]);
    await p.setInputFiles('#file', {
      name: 'generated.png',
      mimeType: 'image/png',
      buffer: Buffer.from(image, 'base64'),
    });
    await p.waitForSelector('#privacy');
    await p.click('#ai');
    await p.click('[data-copy=prompt]:visible');
    assert.match(await p.innerText('#toast'), /enable image export/);
    assert.equal(await p.locator('#dialog').isVisible(), false);
    await p.check('#include');
    await p.click('#ai');
    await p.click('[data-copy=source]:visible');
    assert.match(await p.inputValue('#manual textarea'), /data:image\/png;base64,iVBOR/);
    await p.click('#close');
    await p.click('#reset');
    assert.equal(await p.isChecked('#include'), false);
    for (const width of [320, 375, 430, 820, 1024, 1440]) {
      await p.setViewportSize({ width, height: 850 });
      assert.ok(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'overflow at ' + width,
      );
    }
    console.log(
      'Passed local template, CSS fallback, fullscreen, clipboard fallback, private image opt-in, responsive widths',
    );
  } finally {
    await p.close();
  }
}
async function verify(studio) {
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  try {
    for (const dir of ['React-Code', 'React-Prompt', 'JavaScript'])
      await compare(studio, dir, base + dir + (dir === 'JavaScript' ? '/' : '/dist/') + 'index.html');
    await compare(studio, 'HTML', pathToFileURL(path.join(scratch, 'recorder.html')).href);
  } finally {
    server.close();
  }
  await edgeCases();
  assert.deepEqual(errors, []);
}
(async () => {
  browser = await chromium.launch({
    channel: 'chrome',
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--disable-background-networking',
    ],
  });
  try {
    const studio = await newPage({ permissions: ['clipboard-read', 'clipboard-write'] });
    const { react, usage, prompt } = await collect(studio);
    reactProject('React-Code', react, usage);
    fromPrompt(prompt);
    await verify(studio);
  } finally {
    await browser.close();
  }
})();
