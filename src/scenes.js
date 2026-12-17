// Transitions accept slotted DOM, including live video, without rasterizing it.
function renderTransition({ box, item, $, o, progress, signal }) {
  box.innerHTML =
    '<div class="stage"><section class="sun"><slot name="from"></slot></section><section class="moon"><slot name="to"></slot></section><div class="glass veil" data-lens aria-hidden="true"></div></div>';
  const a = $('.sun'),
    b = $('.moon'),
    veil = $('.veil'),
    stage = $('.stage');
  stage.classList.add(item.id);
  [a, b].forEach((panel, i) => {
    const h = document.createElement('strong');
    h.dir = 'auto';
    h.textContent = i ? o.to : o.from;
    panel.firstChild.append(h);
  });
  let frame;
  const still = () => box.hasAttribute('data-still');
  const clamp = (n) => Math.max(0, Math.min(1, n));
  const fromTitle = a.querySelector('strong'),
    toTitle = b.querySelector('strong');
  function paint(p) {
    const t = o.reverse ? 1 - p : p;
    a.inert = t >= 0.5;
    b.inert = t < 0.5;
    fromTitle.style.opacity = clamp(1 - 4 * t);
    toTitle.style.opacity = clamp((t - 0.68) * 4);
    veil.hidden = t <= 0 || t >= 1;
    const pct = (n) => (100 * n).toFixed(3) + '%';
    if (item.id === 'iris-open') {
      b.style.clipPath = 'circle(' + pct(0.72 * t) + ' at 50% 50%)';
      veil.style.transform = 'scale(' + t + ')';
    } else if (item.id === 'liquid-wipe') {
      const front = (y) => 1.4 * t - 0.2 + Math.sin(4.4 * y + 5 * t) * 0.083;
      const points = ['0 0'];
      for (let i = 0; i <= 40; i++) points.push(pct(front(i / 40)) + ' ' + pct(i / 40));
      points.push('0 100%');
      b.style.clipPath = 'polygon(' + points.join(',') + ')';
      const border = [];
      for (let i = 0; i <= 40; i++) border.push(pct(front(i / 40) - 0.026) + ' ' + pct(i / 40));
      for (let i = 40; i >= 0; i--) border.push(pct(front(i / 40) + 0.026) + ' ' + pct(i / 40));
      veil.style.clipPath = 'polygon(' + border.join(',') + ')';
      veil.style.backgroundPosition = pct(1 - t) + ' center';
    } else {
      const segments = ['0 0'],
        bands = ['0 0'];
      for (let i = 0; i < 7; i++) {
        const l = i / 7,
          h = clamp((t - i * 0.046) / 0.724);
        const rect = (arr, y, z) =>
          arr.push(
            pct(l) + ' 0',
            pct(l) + ' ' + pct(y),
            pct(l + 1 / 7) + ' ' + pct(y),
            pct(l + 1 / 7) + ' ' + pct(z),
            pct(l) + ' ' + pct(z),
            pct(l) + ' 0',
          );
        rect(segments, 0, h);
        if (h > 0 && h < 1) rect(bands, h - 0.067, h + 0.067);
      }
      b.style.clipPath = 'polygon(' + segments.join(',') + ')';
      veil.style.clipPath = 'polygon(' + bands.join(',') + ')';
    }
    if (t === 0) b.style.clipPath = 'inset(100% 0 0)';
    if (t === 1) b.style.clipPath = 'none';
    progress(p);
  }
  function seek(p) {
    cancelAnimationFrame(frame);
    paint(p);
  }
  function replay() {
    cancelAnimationFrame(frame);
    if (o.thumbnail) return paint(item.id === 'iris-open' ? 0.39 : 0.49);
    if (still()) return paint(1);
    const start = performance.now();
    const draw = (now) => {
      const t = Math.max(0, ((now - start) * o.speed) / Math.max(200, +o.duration || 1000));
      // Loop as a ping-pong with a short reading pause at either end.
      const cycle = t % 2.8;
      const x = clamp(!o.loop ? t : cycle <= 1.4 ? cycle : 2.8 - cycle);
      paint(o.curve === 'linear' ? x : o.curve === 'expressive' ? 1 - (1 - x) ** 4 : x * x * (3 - 2 * x));
      if ((o.loop || t < 1) && !signal.aborted) frame = requestAnimationFrame(draw);
    };
    draw(start);
  }
  replay();
  return {
    replay,
    seek,
    dispose() {
      cancelAnimationFrame(frame);
    },
  };
}

function renderScroll({ box, $, o, item, listen, signal, progress }) {
  const names = String(o.items)
    .split(/[,،]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 6);
  if (!names.length) names.push('Glass');
  box.innerHTML =
    '<div class="viewport" tabindex="0" role="region"><div class="rail"><div class="pin"><div class="panels"></div><div class="meter"><i></i></div></div></div></div>';
  const view = $('.viewport'),
    rail = $('.rail'),
    meter = $('.meter i'),
    panels = $('.panels');
  view.setAttribute('aria-label', item.name + ' · Scroll or use arrow keys');
  view.classList.add(item.id);
  const still = () => box.hasAttribute('data-still');
  const cards = names.map((name, i) => {
    const card = document.createElement('article');
    card.className = 'glass pane c' + (i % 3);
    const slot = document.createElement('slot');
    slot.name = 'slide-' + i;
    const n = document.createElement('small');
    n.textContent = '0' + (i + 1) + ' / 0' + names.length;
    const title = document.createElement('strong');
    title.textContent = name;
    title.dir = 'auto';
    const gem = document.createElement('i');
    gem.setAttribute('aria-hidden', 'true');
    slot.append(gem, n, title);
    card.append(slot);
    panels.append(card);
    return card;
  });
  const clamp = (n) => Math.max(0, Math.min(1, n));
  let frame,
    playing = false,
    programmatic;
  function paint(p) {
    const u = (o.reverse ? 1 - p : p) * (names.length - 1);
    meter.style.transform = 'scaleX(' + (0.065 + 0.935 * p) + ')';
    cards.forEach((card, i) => {
      const d = i - u,
        dist = Math.abs(d);
      card.inert = i !== Math.round(u);
      const motion = !(still() && !o.thumbnail);
      if (!motion) {
        card.style.opacity = Number(!card.inert);
        card.style.transform = 'none';
        card.style.filter = 'none';
      } else if (item.id === 'depth-stack') {
        const back = Math.min(2.4, Math.max(0, -d));
        card.style.transform =
          'translateY(' + (d > 0 ? d * 137 : -back * 10) + '%) scale(' + (1 - back * 0.088) + ')';
        card.style.opacity = clamp(2.6 - back);
        card.style.filter = 'brightness(' + (1 - 0.135 * back) + ')';
      } else if (item.id === 'focus-scroll') {
        card.style.transform = 'translateY(' + d * 52 + '%) scale(' + Math.max(0.34, 1 - 0.35 * d) + ')';
        card.style.opacity = clamp(1 - dist * 1.3);
        card.style.filter = 'blur(' + Math.min(13, dist * o.blur) + 'px)';
      } else {
        card.style.transform =
          'perspective(26em) translateX(' +
          d * 108 +
          '%) rotateY(' +
          Math.max(-24, Math.min(24, -d * 25)) +
          'deg) scale(' +
          (1 - 0.15 * clamp(dist)) +
          ')';
        card.style.opacity = clamp(1.46 - 0.85 * dist);
        card.style.filter = 'none';
      }
      card.style.zIndex = item.id === 'depth-stack' && motion ? i : 20 - Math.round(dist * 3);
    });
    progress(p);
  }
  function seek(p) {
    stop();
    view.scrollTop = p * (view.scrollHeight - view.clientHeight);
    programmatic = view.scrollTop;
    paint(p);
  }
  function stop() {
    cancelAnimationFrame(frame);
    playing = false;
    programmatic = undefined;
  }
  function replay() {
    stop();
    if (o.thumbnail) return paint(item.id === 'depth-stack' ? 0.5 : item.id === 'focus-scroll' ? 0 : 0.083);
    if (still()) return seek(0);
    const start = performance.now();
    playing = true;
    function step(now) {
      const t = clamp(((now - start) * o.speed) / Math.max(400, +o.duration || 4000));
      const p =
        o.curve === 'linear'
          ? t
          : o.curve === 'expressive'
            ? 1 - (1 - t) ** 4
            : 0.5 - 0.5 * Math.cos(Math.PI * t);
      view.scrollTop = p * (view.scrollHeight - view.clientHeight);
      paint(p);
      if (t < 1 && !signal.aborted) frame = requestAnimationFrame(step);
      else playing = false;
    }
    step(start);
  }
  function read() {
    if (!playing && !o.thumbnail && view.scrollTop !== programmatic) {
      programmatic = undefined;
      paint(view.scrollTop / Math.max(1, view.scrollHeight - view.clientHeight));
    }
  }
  rail.style.height = 100 + Math.max(1, names.length - 1) * 105 + '%';
  listen(view, 'scroll', read);
  for (const e of ['wheel', 'pointerdown', 'keydown']) listen(view, e, stop);
  if (o.thumbnail) replay();
  else read();
  return { seek, replay, dispose: stop };
}
const sceneStyle = `
 .stage,.viewport{width:16.6em;max-width:100%;height:11.1em;position:relative;overflow:hidden;isolation:isolate;border-radius:1.08em;box-shadow:0 .64em 1.4em -.32em #04133447}
 .stage section,.veil,.panels{position:absolute;inset:0}
 .stage section{display:grid;place-items:center;overflow:hidden}
 slot::slotted(*){width:100%;height:100%;object-fit:cover}
 .stage strong,.pane strong{display:block;font-size:2.08em;letter-spacing:-.055em;line-height:1.23;font-weight:600;text-align:center;max-width:98%;overflow-wrap:anywhere;text-shadow:0 .035em .4em #0a124044}
 strong:dir(rtl){letter-spacing:normal}
`;
const transitionStyle =
  sceneStyle +
  `
 .sun{background:radial-gradient(circle at 28% 46%,#fff7df 0 9%,#ffdd9566 9.4%,transparent 36%),linear-gradient(146deg,#581975,#ed6685 41%,#ffb46f 71%)}
 .moon{background:radial-gradient(circle at 70% 43%,#181a58 12%,#7bb5ff 12.6%,#3356ff 13.7%,transparent 43%),linear-gradient(147deg,#0d1230,#31379a 51%,#826def)}
 .stage section:before,.stage section:after{content:"";position:absolute;inset:60% -8% -20%;transform:skewY(-12deg);background:linear-gradient(160deg,#f7667655,#601956 69%)}
 .stage section:after{inset:77% -8% -30%;transform:skewY(11deg);background:linear-gradient(141deg,#551d4e,#180e32)}
 .stage .moon:before{background:linear-gradient(160deg,#5141df,#0c134c 70%)}
 .stage .moon:after{background:linear-gradient(160deg,#171476,#070b32 76%)}
 .stage .moon:before,.stage .moon:after,.stage .sun:before,.stage .sun:after{pointer-events:none}
 .stage.liquid-wipe .veil{background:linear-gradient(150deg,var(--shine),var(--face) 48%,var(--shine));box-shadow:none}
 .stage.liquid-wipe .veil:before{display:none}
 .stage slot{position:relative;z-index:1;display:grid;width:100%;height:100%;place-items:center}
 .veil{pointer-events:none;border-radius:0;background:linear-gradient(90deg,var(--face),var(--shine),var(--face));background-size:160%}
 .iris-open .veil{width:120%;inset:50% auto auto 50%;translate:-50% -50%;aspect-ratio:1;border-radius:50%;background:radial-gradient(closest-side,transparent 77%,var(--face) 94%,var(--shine));mask-image:radial-gradient(closest-side,transparent 83%,#000 94%)}
 .prism-fold .veil{background:repeating-linear-gradient(90deg,var(--shine),var(--face) 3%,transparent 11%,var(--shine) 14.2857%);background-size:100%}
`;
const scrollStyle =
  sceneStyle +
  `
 .viewport{overflow-y:auto;scrollbar-width:thin;scrollbar-color:#ffffff66 transparent;touch-action:pan-y;overflow-anchor:none}
 .viewport:focus-visible{outline-offset:3px}
 .rail{position:relative}
 .pin{position:sticky;top:0;height:11.1em;overflow:hidden}
 .panels{display:grid;place-items:center}
 .pane{position:absolute;width:77%;height:69%;display:grid;overflow:hidden;padding:1.16em;align-content:end;--radius:1em;background:linear-gradient(130deg,var(--face),#26208539),radial-gradient(ellipse at 108% 108%,#27babacc,transparent 77%),#15397966}
 .pane slot::slotted(*){position:absolute;inset:0}
 .pane small{position:absolute;top:1.48em;left:1.55em;font-weight:550;font-size:.69em;letter-spacing:.08em}
 .pane strong{text-align:start;font-size:1.55em;position:relative}
 .pane i{position:absolute;right:7%;top:10%;width:36%;aspect-ratio:1;transform:rotate(-27deg) scaleY(.72);border-radius:50%;
 background:conic-gradient(from 80deg,#4b5bd3,#edb3ff,#7348f4,#86efff,#fff,#4b5bd3);
 mask-image:radial-gradient(closest-side,transparent 51%,#000 53%);box-shadow:inset 0 .14em .3em #fff,inset .21em -.16em .5em #181b7a}
 .pane.c1{background:linear-gradient(146deg,#e65c78c9,#95157169),var(--face)}
 .c1 i{border-radius:31%;transform:rotate(32deg);mask:none;background:linear-gradient(125deg,#ffdebd,#f87c66,#7c27ac)}
 .pane.c2{background:linear-gradient(126deg,#1a2749ab,#5974e8cc),var(--face)}
 .c2 i{transform:none;mask:none;background:radial-gradient(circle at 30% 14%,white,#fff1b8 11%,#a3baff 38%,#413eeb 74%,#77dfff)}
 .meter{position:absolute;z-index:25;inset:auto 36% .46em;height:.13em;border-radius:2em;background:#ffffff44;overflow:hidden}
 .meter i{display:block;height:100%;background:currentColor;transform-origin:left}
 .focus-scroll .pane{width:88%;height:82%;place-items:center;align-content:center;background:var(--face)}
 .focus-scroll strong{font-size:2.32em}
 .focus-scroll .pane i{width:44%;top:9%;right:13%;opacity:.48}
 .glass-rail .pane{width:61%;height:79%}
 .glass-rail .pane i{width:52%;top:12%}
`;
export const transitions = [
  ['iris-open', 'Glass Iris', 'Daybreak', 'Eclipse'],
  ['liquid-wipe', 'Liquid Wipe', 'Solstice', 'Midnight'],
  ['prism-fold', 'Prism Fold', 'Golden hour', 'Blue hour'],
].map(([id, name, from, to]) => ({
  id,
  name,
  group: 'Transitions',
  scene: 'cloud',
  help: 'Scrub the transition or replay it. Replace either scene using the from and to slots.',
  defaults: { from, to, duration: 1550, reverse: false, loop: true, blur: 3, opacity: 14 },
  css: transitionStyle,
  render: renderTransition,
}));
export const scrollEffects = [
  ['depth-stack', 'Depth Stack', 'aurora', 'Discover, Create, Share'],
  ['focus-scroll', 'Focus Scroll', 'space', 'Imagine, Build, Launch'],
  ['glass-rail', 'Glass Rail', 'sky', 'Orbit, Quartz, Pearl'],
].map(([id, name, scene, items]) => ({
  id,
  name,
  group: 'Scroll Animations',
  scene,
  help: 'Scroll inside the frame, swipe up or focus it and use the arrow keys. Replay runs a guided pass.',
  defaults: { items, duration: 4800, reverse: false, opacity: 18, blur: 10 },
  css: scrollStyle,
  render: renderScroll,
}));
