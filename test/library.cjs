// Optional integration suite. Use Chrome with playwright, esbuild, react and react-dom.
const { chromium } = require('playwright');
const esbuild = require('esbuild');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'glass-library-'));
const write = (file, text) => fs.writeFileSync(path.join(scratch, file), text);
const studio = pathToFileURL(path.resolve(__dirname, '../dist/Studio.html')).href;
const errors = [];
const url = (name) => pathToFileURL(path.join(scratch, name)).href;
const route = async (p, id) => {
  await p.evaluate((id) => (location.hash = id), id);
  await p.waitForSelector('#widget [data-glass="' + id + '"]');
};
async function testControls(p) {
  const get = (selector) => p.locator('#widget ' + selector);
  await p.goto(studio);
  assert.equal(await p.locator('.entry').count(), 34);
  await p.click('.groups a[href="#text-animations"]');
  await p.waitForSelector('.groups a[href="#text-animations"][aria-current]');
  assert.equal(await p.locator('.entry:visible').count(), 7);
  await p.fill('#find', 'prism');
  assert.equal(await p.locator('.entry:visible').count(), 1);
  await p.fill('#find', '');
  await p.click('.groups a[href="#library"]');
  await p.click('.entry[href="#toggle"]');
  const mode = get('[role=switch]');
  await mode.press('Space');
  assert.equal(await mode.getAttribute('aria-checked'), 'true');
  assert.equal(await p.isChecked('#option-value'), true);
  await p.locator('#option-speed').press('ArrowRight');
  assert.equal(await mode.getAttribute('aria-checked'), 'true');
  await p.fill('#option-onLabel', 'عمل');
  assert.equal(await get('.b').innerText(), 'عمل');
  await p.click('#uiReset');
  assert.equal(await mode.getAttribute('aria-checked'), 'false');
  await route(p, 'navbar');
  await get('a').first().press('ArrowRight');
  assert.equal(await get('a[aria-current]').innerText(), 'Draft');
  await p.fill('#option-items', 'الوارد,المسودات,الرسائل');
  await p.fill('#option-hrefs', '/inbox,/drafts,/sent');
  await get('a').last().click();
  assert.equal(await p.inputValue('#option-value'), '2');
  await route(p, 'button');
  await get('button').click();
  assert.match(await p.innerText('#toast'), /Action/);
  await p.check('#option-disabled');
  assert.equal(await get('button').isDisabled(), true);
  await route(p, 'toast');
  await get('.close').click();
  assert.equal(await get('.notice').isVisible(), false);
  await get('.again').click();
  assert.equal(await get('.notice').isVisible(), true);
  await route(p, 'checkbox');
  await get('input').press('Space');
  assert.equal(await p.isChecked('#option-value'), false);
  await route(p, 'slider');
  await get('input').press('ArrowRight');
  assert.equal(await get('output').innerText(), '65%');
  await route(p, 'search');
  await get('input').fill('كرار');
  assert.equal(await p.inputValue('#option-value'), 'كرار');
  await get('input').press('Escape');
  assert.equal(await get('input').inputValue(), '');
  await route(p, 'select');
  await get('select').selectOption({ index: 2 });
  assert.equal(await p.inputValue('#option-value'), '2');
  await route(p, 'modal');
  await get('button.launch').click();
  assert.equal(await get('dialog').isVisible(), true);
  await p.keyboard.press('Escape');
  await get('dialog').waitFor({ state: 'hidden' });
  await route(p, 'accordion');
  await get('summary').press('Enter');
  await get('p').waitFor({ state: 'visible' });
  await route(p, 'card');
  await get('button').click();
  assert.match(await p.innerText('#toast'), /Explore/);
  await route(p, 'field');
  await get('input').fill('demo@example.test');
  await get('input').press('Enter');
  assert.equal(await p.innerText('#toast'), 'Submitted');
  await route(p, 'tooltip');
  await get('button').focus();
  assert.ok(await get('[role=tooltip]').isVisible());
  await get('button').press('Escape');
  assert.equal(await get('[role=tooltip]').isVisible(), false);
  await route(p, 'progress');
  await p.locator('#option-value').press('ArrowRight');
  assert.equal(await get('[role=progressbar]').getAttribute('aria-valuenow'), '73');
  await route(p, 'pagination');
  await get('[aria-label="Next page"]').click();
  assert.equal(await get('[aria-current]').innerText(), '3');
  await p.locator('#option-pages').press('Home');
  assert.equal(await get('[aria-current]').innerText(), '2');
  await route(p, 'reveal');
  await p.fill('#option-label', 'زجاج سائل');
  assert.equal(await get('h2 span').count(), 3);
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await get('.kit[data-still]').waitFor();
  assert.equal(await get('h2').evaluate((el) => el.getAnimations({ subtree: true }).length), 0);
  await p.emulateMedia({ reducedMotion: 'no-preference' });
}
async function exportAll(p, items) {
  // Get the same text a clipboard action produces without touching the system clipboard.
  await p.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (content) => (window.copied = content) },
    }),
  );
  const copy = async (key) => {
    await p.evaluate(() => (window.copied = null));
    await p.evaluate((k) => {
      document.querySelector('#ai').click();
      document.querySelector('#aiMenu [data-copy="' + k + '"]').click();
    }, key);
    const source = await p.evaluate(() => window.copied);
    assert.ok(source && source.length > 50, key);
    return source;
  };
  for (const item of items) {
    const { id, name } = item;
    await route(p, id);
    if (id === 'toggle') await p.fill('#option-onLabel', 'نهار');
    if (id === 'navbar') await p.fill('#option-hrefs', '/inbox,/drafts');
    if (id === 'button') await p.fill('#option-label', '</script><button>Test');
    if (id === 'reveal') await p.fill('#option-label', 'زجاج سائل');
    await p.evaluate(() => {
      document.getElementById('code').click();
      document.querySelector('#formats button').click();
    });
    const prompt = await copy('prompt'),
      src = await copy('source'),
      use = await copy('usage');
    const match = prompt.match(/File: (\w+\.jsx)\n```jsx\n([\s\S]+?)\n```/);
    assert.equal(match?.[1], name + '.jsx');
    assert.equal(match[2], src.trimEnd());
    assert.ok(prompt.includes(use));
    assert.doesNotMatch(src, /\.\.\/src\/|createGlass\(|from ['"]\.\//);
    write(name + '.jsx', match[2]);
    write(id + '-example.jsx', use);
    if (['toggle', 'button', 'navbar'].includes(id)) write(id + '-prompt.md', prompt);
    await p.evaluate(() => document.querySelectorAll('#formats button')[1].click());
    const vanilla = await copy('source');
    write(id + '.js', vanilla);
    assert.doesNotMatch(vanilla, /from 'react'/);
    await p.evaluate(() => document.querySelectorAll('#formats button')[2].click());
    const html = await copy('source');
    assert.equal(html.match(/<\/script>/g).length, 1);
    write(id + '.html', html);
  }
}
async function verify(b, items) {
  const p = await b.newPage({ viewport: { width: 375, height: 800 } });
  p.setDefaultTimeout(5000);
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  for (const { id } of items) {
    await p.goto(url(id + '.html'));
    const control = p.locator('[data-glass="' + id + '"]');
    await control.waitFor();
    assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth), id + ' overflow');
    if (id === 'toggle') {
      assert.equal(await control.locator('.b').textContent(), 'نهار');
      await control.locator('button').click();
      assert.equal(await control.locator('button').getAttribute('aria-checked'), 'true');
    }
    if (id === 'button') assert.equal(await control.locator('button').textContent(), '</script><button>Test');
    if (id === 'navbar') assert.equal(await control.locator('nav a').first().getAttribute('href'), '/inbox');
    if (['reveal', 'shimmer', 'words', 'orbit', 'ripple', 'loader'].includes(id)) {
      assert.ok(
        await control.evaluate(
          (node) => node.shadowRoot.querySelector('.kit').getAnimations({ subtree: true }).length > 0,
        ),
        id + ' animation',
      );
    }
  }
  console.log('HTML', items.length, 'standalone exports verified');
  for (const react of [true, false]) {
    const main = react
      ? "import React from 'react';import {createRoot} from 'react-dom/client';\n" +
        items.map(({ id, name }) => 'import ' + name + " from './" + id + "-example.jsx';").join('\n') +
        "const r=createRoot(document.getElementById('root'));r.render(<React.StrictMode>" +
        items.map(({ name }) => '<' + name + '/>').join('') +
        '</React.StrictMode>);window.dispose=()=>r.unmount();'
      : items.map(({ id, name }) => 'import ' + name + " from './" + id + ".js';").join('\n') +
        'const widgets=[' +
        items.map(({ name }) => name + "(document.getElementById('root'))").join(',') +
        '];window.dispose=()=>widgets.forEach(w=>w.dispose());';
    const result = esbuild.buildSync({
      stdin: { contents: main, resolveDir: scratch, loader: 'jsx' },
      nodePaths: [path.resolve(require.resolve('react/package.json'), '../..')],
      bundle: true,
      write: false,
      define: { 'process.env.NODE_ENV': '"development"' },
    });
    await p.goto('about:blank');
    await p.setContent(
      '<div id="root" style="display:grid;gap:32px;place-items:center;background:#51698f"></div>',
    );
    await p.addScriptTag({ content: result.outputFiles[0].text });
    await p.waitForSelector('[data-glass=toggle]');
    assert.equal(await p.locator('[data-glass]').count(), items.length);
    await p.locator('[data-glass=toggle] button').click();
    assert.equal(await p.locator('[data-glass=toggle] button').getAttribute('aria-checked'), 'true');
    await p.locator('[data-glass=toast] .close').click();
    assert.equal(await p.locator('[data-glass=toast] .again').isVisible(), true);
    await p.evaluate(() => window.dispose());
    assert.equal(await p.locator('[data-glass]').count(), 0);
    console.log(
      react ? 'React from prompt' : 'JavaScript',
      items.length,
      'verified in clean bundle with disposal',
    );
  }
  await p.close();
}
(async () => {
  const { glassCatalog } = await import('../src/controls.js');
  const items = glassCatalog.map(({ id, name }) => ({ id, name: name.replaceAll(' ', '') }));
  console.log('Exports', scratch);
  const b = await chromium.launch({
    channel: 'chrome',
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--disable-background-networking',
    ],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1320, height: 850 } });
    p.setDefaultTimeout(18000);
    p.on('pageerror', (e) => {
      console.error(e.message.slice(0, 200));
      errors.push(e.message);
    });
    await testControls(p);
    console.log('Studio interaction passed');
    await exportAll(p, items);
    await p.close();
    await verify(b, items);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(String(e.stack).slice(0, 1050));
  process.exitCode = 1;
});
