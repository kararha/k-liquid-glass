// Chrome integration tests for the source API. All content is generated in memory.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { buildSync } = require('esbuild');
const { resolve } = require('node:path');

async function run() {
  const script = buildSync({
    entryPoints: [resolve(__dirname, '../src/controls.js')],
    bundle: true,
    format: 'iife',
    globalName: 'Glass',
    write: false,
  }).outputFiles[0].text;
  const browser = await chromium.launch({
    channel: 'chrome',
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--disable-background-networking',
    ],
  });
  const errors = [];
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 760 } });
    p.setDefaultTimeout(4500);
    p.on('pageerror', (e) => errors.push(e.message));
    await p.setContent(
      '<style>body{margin:0;background:linear-gradient(120deg,#98d,#234);display:grid;place-items:center;height:100vh}</style><main></main>',
    );
    await p.addScriptTag({ content: script });
    await p.evaluate(() => {
      window.mount = (id, options = {}) => {
        window.handle?.dispose();
        window.handle = Glass.createGlassUI(document.querySelector('main'), id, options);
        window.root = handle.element.shadowRoot;
        window.get = (s) => root.querySelector(s);
      };
      mount('toggle');
    });
    const trace = await p.evaluate(() => {
      const positions = [];
      for (const ms of [0, 167, 292, 417, 840, 167]) {
        handle.seek(ms / 840);
        const ball = get('.knob');
        const dx = new DOMMatrix(getComputedStyle(ball).transform).m41;
        positions.push(1 + dx / (7.16 * parseFloat(getComputedStyle(ball).fontSize)));
      }
      return [get('.mode').classList.contains('gpu'), ...positions];
    });
    assert.ok(trace[0], 'WebGL2 shader linked');
    assert.ok(Math.abs(trace[1]) < 0.001 && trace[2] > 0.48 && trace[2] < 0.56);
    assert.ok(Math.abs(trace[3] - 1) < 0.03 && trace[4] > 1.1 && trace[4] < 1.15);
    assert.equal(trace[5], 1);
    assert.equal(trace[2], trace[6], 'seek reproducible after overshoot');
    await p.evaluate(() => {
      handle.update({ gpu: false });
      handle.replay();
    });
    await p.waitForFunction(() => get('.knob').style.getPropertyValue('--warp') !== '');
    const reverses = await p.evaluate(() => {
      const before = get('.knob').style.transform;
      handle.replay();
      const after = get('.knob').style.transform;
      handle.update({ motion: false });
      return [
        before === after,
        get('.mode').getAttribute('aria-checked'),
        get('.knob').style.transform,
        !!get('canvas'),
      ];
    });
    assert.deepEqual(reverses, [true, 'false', 'translateX(0em)', false]);
    await p.evaluate(() => mount('navbar'));
    await p.waitForFunction(() => get('.indicator').style.getPropertyValue('--warp') !== '');
    assert.equal(
      await p.evaluate(() => new Set([...root.querySelectorAll('filter')].map((el) => el.id)).size),
      2,
    );
    await p.evaluate(() => mount('button'));
    const btn = p.locator('button');
    await btn.hover({ position: { x: 12, y: 14 } });
    assert.ok(await btn.evaluate((el) => parseFloat(el.style.getPropertyValue('--ry')) < 0));
    console.log('Spring seek, reversal, both switch renderers, nested bevels and tilt passed');
    for (const id of ['words', 'morph']) {
      const visible = await p.evaluate((id) => {
        mount(id, { items: 'نُور، حَرَكَة, زُجاج' });
        return [0.18, 0.52, 0.86].map((t) => {
          handle.seek(t);
          return [...root.querySelectorAll('h2 span')]
            .filter((el) => +getComputedStyle(el).opacity > 0.9)
            .map((el) => el.innerText)
            .join('');
        });
      }, id);
      assert.deepEqual(visible, ['نُور', 'حَرَكَة', 'زُجاج']);
    }
    const titles = await p.evaluate(() => {
      mount('reveal', { label: 'كَرّار حَيْدَر' });
      return [get('h2').textContent, get('h2').getAnimations({ subtree: true }).length];
    });
    assert.deepEqual(titles, ['كَرّار حَيْدَر', 2]);
    for (const id of ['reveal', 'shimmer', 'sweep', 'glass-text', 'scan']) {
      const states = await p.evaluate((id) => {
        mount(id, { label: 'كَرّار حَيْدَر', reverse: true, loop: false });
        return [0.25, 0.58, 0.25].map((t) => {
          handle.seek(t);
          return [...root.querySelectorAll('h2,span,i')].map((el) => {
            const s = getComputedStyle(el);
            return [s.backgroundPosition, s.left, s.clipPath, s.opacity, s.filter];
          });
        });
      }, id);
      assert.deepEqual(states[0], states[2], id);
      assert.notDeepEqual(states[0], states[1], id);
    }
    console.log('Seven text effects, Arabic shaping, separators and repeated seeks passed');
    for (const id of ['iris-open', 'prism-fold', 'liquid-wipe']) {
      const frames = await p.evaluate((id) => {
        mount(id);
        const el = document.createElement('article');
        el.textContent = 'Custom';
        handle.setContent('to', el);
        return [0, 0.4, 0.78, 1, 0.4].map((t) => {
          handle.seek(t);
          return [get('.moon').style.clipPath, get('.moon').inert, el.assignedSlot?.name];
        });
      }, id);
      assert.equal(frames[0][1], true);
      assert.deepEqual(frames[3], ['none', false, 'to']);
      assert.notEqual(frames[1][0], frames[2][0]);
      assert.deepEqual(frames[1], frames[4]);
    }
    for (const id of ['depth-stack', 'focus-scroll', 'glass-rail']) {
      await p.evaluate((id) => {
        mount(id);
        handle.setContent('slide-1', document.createElement('article'));
        handle.seek(0.5);
      }, id);
      const viewport = p.locator('.viewport');
      await viewport.focus();
      await p.keyboard.press('End');
      await p.waitForFunction(() => !root.querySelectorAll('.pane')[2].inert);
      await viewport.hover();
      await p.mouse.wheel(0, -1100);
      await p.waitForFunction(() => !root.querySelectorAll('.pane')[0].inert);
      assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    }
    await p.emulateMedia({ reducedMotion: 'reduce' });
    assert.ok(
      await p.evaluate(() => {
        mount('sweep');
        handle.replay();
        const quiet = get('.sweep').hidden && get('.kit').getAnimations({ subtree: true }).length === 0;
        mount('iris-open');
        handle.replay();
        const finished = get('.moon').style.clipPath === 'none';
        handle.dispose();
        return quiet && finished && !document.querySelector('[data-glass]');
      }),
    );
    assert.deepEqual(errors, []);
    console.log('Transitions, content slots, wheel, keyboard, reduced motion and cleanup passed');
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
