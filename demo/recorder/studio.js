const elem = (id) => document.getElementById(id);
const stage = elem('stage'),
  photo = elem('source'),
  screenCanvas = elem('surface'),
  inkCanvas = elem('ink');
const back = photo.getContext('2d'),
  art = inkCanvas.getContext('2d'),
  velvet = makeSet();
const choices = (id) => Array.from(elem(id).querySelectorAll('button'));
const active = (id, n) => choices(id).forEach((b, j) => b.setAttribute('aria-pressed', String(n === j)));
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const presets = [
  { depth: 0.91, frost: 0.31, dispersion: 0.62, bevel: 0.69, shine: 0.94, darken: 0, glowSpread: 0.88 },
  { depth: 0.67, frost: 0.81, dispersion: 0.21, bevel: 0.49, shine: 0.77, darken: 0.02, glowSpread: 0.75 },
  { depth: 0.89, frost: 0.28, dispersion: 0.42, bevel: 0.83, shine: 0.96, darken: 0.6, glowSpread: 0.91 },
];
const vals = {},
  fields = {},
  flags = ['base', 'inner', 'glyph', 'glow'];
const motionKeys = [
  [0, 0, 0, 0],
  [24, 0, 0, 0],
  [39, 1.09, 0.81, 0],
  [48, 0.966, 0.54, 0],
  [57, 1, 0.24, 0],
  [73, 1, 0.18, 0],
  [90, 1, 0.79, 0],
  [108, 1, 0.15, 0],
  [125, 1, 0.67, -0.62],
  [144, 1, 0.51, -0.59],
  [157, 1, 0.19, 0.13],
  [165, 1, 0.24, -0.032],
  [181, 1, 0.84, 0],
  [195, 1, 0.42, 0],
  [217, 0, 0, 0],
  [239, 0, 0, 0],
].map(([f, open, level, pull]) => ({ time: f / 60, open, level, pull }));
const cfg = () => Object.fromEntries(flags.map((k) => [k, elem(k).checked]));
let engine,
  kind = 0,
  frame = 90,
  playing = false,
  epoch = 0,
  queued = 0,
  previous = 0,
  drag = null,
  live = null,
  output;

const rest = { open: 1, px: 460, py: 166, dx: 0, dy: 0, angle: -2.38 };
let target = { ...rest },
  current = { ...rest },
  speed = {};
function display(kind) {
  const copy = [
    ['Nested glass', 'The inner button bends the surface below it. The icon and timer stay sharp.'],
    ['Optical lens', 'Drag the lens across the scene. Use the grid to see which lines bend and where.'],
    ['Glass panel', 'Compare the clarity of the type with the background at different frost levels.'],
  ];
  elem('title').textContent = copy[kind][0];
  elem('subtitle').textContent = copy[kind][1];
  elem('inner').parentElement.hidden = kind !== 0;
  elem('glyph').parentElement.hidden = kind === 1;
  active('modes', kind);
}
function clearMotion() {
  playing = false;
  live = null;
  elem('play').textContent = '▶  Motion';
}
function timeline(value) {
  const s = sampleFrame(value, 60, motionKeys);
  frame = value;
  elem('frame').value = frame;
  elem('time').textContent = String(frame).padStart(3, '0') + ' / 239';
  const progress = capsule((frame - 104) / 51);
  current = {
    open: s.open,
    px: 542 - 300 * progress,
    py: 188,
    dx: 0,
    dy: s.pull,
    angle: -1.02 - (2.37 * frame) / 239,
  };
  speed = {};
  target = { ...current };
  return s;
}
function draw() {
  const f = cfg(),
    s = sampleFrame(frame, 60, motionKeys),
    t = current.open;
  const seconds = live == null ? Math.max(0, (frame - 26) / 60) : live;
  const envelope = live == null ? s.level : 0.42 + 0.27 * Math.sin(seconds * 7) + 0.18 * Math.sin(seconds * 13.2);
  const a = recorderPose(t, seconds, f.glow ? envelope : 0);
  a.pull = [current.px, current.py, current.dx, current.dy];
  a.lightAngle = current.angle;
  a.shell = { ...vals, opacity: Number(f.base) };
  a.lens = { shine: vals.shine, glint: vals.shine };
  a.ink = f.glyph;
  a.nested = f.inner;
  const geo = recorderGeometry(720, 540, a);
  let layers = f.inner ? geo.layers : geo.layers.slice(0, 1);
  const shell = geo.layers[0];
  if (kind) {
    layers = [shell];
    if (kind === 1) {
      const size = 143 + 135 * t;
      const x = live == null ? 0.5 - 0.19 * Math.cos(frame / 42) : 0.5;
      const position = moved ? current.px / 720 : x;
      Object.assign(shell, {
        x: position,
        y: moved ? current.py / 540 : 0.5,
        width: size / 720,
        height: size / 540,
        round: 1,
        pinch: 0,
        pullX: 0,
        pullY: 0,
        zoom: 0.59,
        convexity: 0.24,
        pulse: shell.pulse * 0.27,
      });
    } else
      Object.assign(shell, {
        width: 0.37 + 0.3 * t,
        height: 0.36 + 0.078 * t,
        round: 0.38,
        pinch: 0,
        pulse: shell.pulse * 0.43,
      });
  }
  output = { layers, pose: a, kind };
  if (engine) engine.drawLayers(layers);
  else {
    const b = elem('fallback');
    Object.assign(b.style, {
      top: 100 * shell.y + '%',
      left: 100 * shell.x + '%',
      width: 100 * shell.width + '%',
      height: 100 * shell.height + '%',
      opacity: shell.opacity,
      borderRadius:
        Math.min(stage.clientWidth * shell.width, stage.clientHeight * shell.height) * shell.round * 0.5 + 'px',
      backdropFilter: 'blur(' + vals.frost * 20 + 'px)',
    });
  }
  art.setTransform(2, 0, 0, 2, 0, 0);
  art.clearRect(0, 0, 720, 540);
  if (kind === 0 && f.glyph) recorderInk(art, geo, a);
  if (kind === 2 && f.glyph) {
    art.save();
    art.fillStyle = 'white';
    art.textAlign = 'center';
    art.shadowColor = '#0007';
    art.shadowBlur = 14;
    art.font = '500 13px ui-monospace,monospace';
    art.fillText('K   /   MATERIALS', 360, 247);
    art.font = '500 ' + (28 + 9 * t) + 'px -apple-system,Arial';
    art.fillText('Liquid Glass', 360, 298);
    art.restore();
  }
  elem('status').textContent = playing ? 'Motion study' : live != null ? 'Simulated input' : 'Material preview';
  elem('message').textContent =
    kind === 1
      ? 'Drag the lens over the background'
      : playing
        ? 'Frame-driven motion'
        : 'Drag an edge or tap to ' + (t > 0.5 ? 'collapse' : 'expand');
  elem('toggle').textContent = t > 0.5 ? 'Collapse' : 'Expand';
}
let moved = false;
function run(timestamp) {
  queued = 0;
  let pending = false;
  const dt = Math.max(0, Math.min(0.06, (timestamp - previous) / 1000));
  previous = timestamp;
  if (playing) {
    moved = false;
    timeline(Math.min(239, Math.max(0, Math.floor((timestamp - epoch) * 0.06))));
    if (frame === 239) clearMotion();
    else pending = true;
  } else {
    if (live != null) {
      live = Math.max(0, (timestamp - epoch) / 1000);
      pending = true;
    }
    for (const k of Object.keys(target)) {
      const [x, v] = spring(
        current[k],
        speed[k] || 0,
        target[k],
        dt,
        k === 'open' ? 18 : 27,
        k === 'open' ? 0.59 : 0.69,
      );
      const settle = reduce.matches || Math.abs(x - target[k]) + Math.abs(v) < 0.0003;
      current[k] = settle ? target[k] : x;
      speed[k] = settle ? 0 : v;
      if (!settle) pending = true;
    }
  }
  draw();
  if (pending) refresh();
}
function refresh() {
  if (!queued) queued = requestAnimationFrame(run);
}
function change() {
  clearMotion();
  target.open = current.open > 0.5 ? 0 : 1;
  if (target.open && kind === 0) {
    epoch = performance.now();
    live = 0;
  }
  refresh();
}
function poster(n, image) {
  if (n === 0) back.drawImage(velvet({ offsetY: -25, lift: -31, sceneScale: 1.035 }), 0, 0);
  else if (n === 3) {
    const z = Math.max(photo.width / image.width, photo.height / image.height);
    back.drawImage(
      image,
      (photo.width - image.width * z) / 2,
      (photo.height - image.height * z) / 2,
      image.width * z,
      image.height * z,
    );
  } else paint(photo, n - 1);
  active('choices', n);
  engine?.setSource(photo);
  draw();
}
function startEngine() {
  try {
    engine = createGlass(screenCanvas);
    engine.setSource(photo);
    elem('fallback').hidden = true;
    screenCanvas.hidden = false;
    elem('notice').textContent = 'WebGL 2  ·  Local texture';
  } catch (err) {
    engine = null;
    elem('fallback').hidden = false;
    screenCanvas.hidden = true;
    elem('notice').textContent = 'CSS fallback · refraction and nested lens unavailable';
  }
  draw();
}
for (const [key, label] of Object.entries({
  depth: 'Refraction',
  frost: 'Frost',
  dispersion: 'Dispersion',
  bevel: 'Edge depth',
  shine: 'Highlights',
  darken: 'Tint',
  glowSpread: 'Glow spread',
})) {
  const row = document.createElement('label');
  row.innerHTML =
    '<span class="two">' +
    label +
    '<output></output></span><input type="range" min="0" max="100" aria-label="' +
    label +
    '">';
  const bar = row.querySelector('input'),
    out = row.querySelector('output');
  const set = (v) => {
    bar.value = Math.round(v * 100);
    out.textContent = v.toFixed(2);
    vals[key] = v;
  };
  fields[key] = set;
  bar.oninput = () => {
    set(+bar.value / 100);
    active('skins', -1);
    draw();
  };
  elem('knobs').append(row);
}
function apply(n) {
  active('skins', n);
  for (const k in fields) fields[k](presets[n][k]);
}
choices('skins').forEach(
  (el, i) =>
    (el.onclick = () => {
      apply(i);
      draw();
    }),
);
choices('modes').forEach(
  (el, i) =>
    (el.onclick = () => {
      kind = i;
      display(i);
      clearMotion();
      moved = false;
      timeline(90);
      draw();
    }),
);
choices('choices').forEach((el, i) => (el.onclick = () => poster(i)));
flags.forEach((k) => (elem(k).onchange = draw));
elem('file').onchange = async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const image = await createImageBitmap(file);
    poster(3, image);
    image.close();
  } catch (err) {
    elem('notice').textContent = 'Choose a readable PNG, JPEG or WebP.';
  }
  event.target.value = '';
};
elem('reset').onclick = () => {
  clearMotion();
  moved = false;
  for (const k of flags) elem(k).checked = true;
  apply(0);
  timeline(90);
  poster(0);
};
elem('frame').oninput = (e) => {
  clearMotion();
  moved = false;
  timeline(+e.target.value);
  draw();
};
elem('play').onclick = () => {
  if (playing) {
    clearMotion();
    draw();
    return;
  }
  live = null;
  playing = true;
  elem('play').textContent = 'Ⅱ  Pause';
  if (frame === 239 || frame === 90) frame = 0;
  epoch = performance.now() - (frame * 1000) / 60;
  refresh();
};
elem('toggle').onclick = change;
function pointer(e) {
  const r = inkCanvas.getBoundingClientRect();
  return [720 * capsule((e.clientX - r.left) / r.width), 540 * capsule((e.clientY - r.top) / r.height)];
}
stage.onpointerdown = (e) => {
  if (!e.isPrimary) return;
  if (playing) clearMotion();
  const [x, y] = pointer(e);
  drag = { x, y, moved: false };
  stage.setPointerCapture(e.pointerId);
};
stage.onpointermove = (e) => {
  if (!e.isPrimary) return;
  if (playing) return;
  const [x, y] = pointer(e);
  if (drag && Math.hypot(x - drag.x, y - drag.y) > 3) drag.moved = true;
  if (kind === 1 && !drag) return;
  if (kind === 1) moved = true;
  target.px = x;
  target.py = y;
  const angle = Math.atan2(y - 270, x - 360);
  target.angle = angle + Math.round((current.angle - angle) / (2 * Math.PI)) * 2 * Math.PI;
  if (drag) {
    target.dx = Math.tanh((x - drag.x) / 62) * 0.82;
    target.dy = Math.tanh((y - drag.y) / 45) * 0.84;
  } else if (kind !== 1) {
    const rr = Math.max(Math.abs(x - 360) - (output.pose.w - output.pose.h) / 2, 0);
    const reach = Math.exp(-(((Math.hypot(rr, y - 273) - output.pose.h * 0.5) / 32) ** 2));
    target.dy = 0.29 * Math.sign(y - 273) * reach;
    target.dx = 0.17 * Math.sign(x - 360) * reach;
  }
  refresh();
};
function relax() {
  target.dx = 0;
  target.dy = 0;
  refresh();
}
stage.onpointerup = () => {
  if (drag && !drag.moved) change();
  drag = null;
  relax();
};
stage.onlostpointercapture = () => {
  drag = null;
  relax();
};
stage.onpointerleave = () => {
  if (!drag) relax();
};
stage.onkeydown = (e) => {
  if (['Enter', ' '].includes(e.key)) {
    e.preventDefault();
    change();
  }
};
screenCanvas.onwebglcontextlost = (e) => {
  e.preventDefault();
  engine = null;
  elem('fallback').hidden = false;
  screenCanvas.hidden = true;
  elem('notice').textContent = 'Recovering GPU context';
  draw();
};
screenCanvas.onwebglcontextrestored = startEngine;
function snapshot() {
  const json = (v) => JSON.stringify(v, null, 2);
  if (kind === 0)
    return (
      "import {createRecorderSurface} from './src/recorder.js';\n\n// Two overlaid canvases at the same 4:3 aspect ratio.\nconst recorder = createRecorderSurface(glassCanvas, inkCanvas);\nrecorder.setSource(source);\nconst pose = " +
      json(output.pose) +
      ';\nrecorder.draw(pose);\n// Drive pose.level with your own input in [0, 1].\n// recorder.dispose() on unmount.'
    );
  return (
    "import {createGlass} from './src/index.js';\n\nconst surface = createGlass(glassCanvas);\nsurface.setSource(source);\nsurface.drawLayers(" +
    json(output.layers) +
    ');\n// Add labels on a separate layer.\n// surface.dispose() on unmount.'
  );
}
elem('code').onclick = () => {
  clearMotion();
  elem('snippet').textContent = snapshot();
  elem('copy').textContent = 'Copy JavaScript';
  elem('dialog').showModal();
};
elem('close').onclick = () => elem('dialog').close();
elem('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(elem('snippet').textContent);
    elem('copy').textContent = 'Copied';
  } catch (error) {
    const range = document.createRange();
    range.selectNodeContents(elem('snippet'));
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    elem('copy').textContent = 'Selected · copy now';
  }
};
apply(0);
timeline(90);
display(0);
poster(0);
startEngine();
