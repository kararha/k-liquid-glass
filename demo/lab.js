const $ = (id) => document.getElementById(id);
const stage = $('stage'),
  canvas = $('glass'),
  source = $('back'),
  basic = $('basic');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const agree = (b, active) => b.setAttribute('aria-pressed', String(active));
const forms = [...$('forms').children],
  scenes = [...$('backgrounds').children];
const presets = [
  { width: 0.255, height: 0.367, round: 1 },
  { width: 0.615, height: 0.34, round: 1 },
  { width: 0.565, height: 0.505, round: 0.34 },
];
const first = { depth: 0.75, frost: 0.07, dispersion: 0.56, shine: 0.84, zoom: 0.15 };
const props = { ...first },
  controls = {};
const keys = [
  [0, 0.255, 0.367, 0.22, 0.18, 0, 0, 0],
  [0.48, 0.255, 0.367, 0.28, 0.3, 0, 0, 0],
  [0.72, 0.652, 0.306, 0.67, 0.39, 0.082, -0.14, 0.58],
  [0.88, 0.603, 0.353, 0.74, 0.49, 0, 0.085, 0.25],
  [1.08, 0.615, 0.34, 0.73, 0.6, 0, 0, 0.3],
  [1.8, 0.615, 0.34, 0.34, 0.39, 0, -0.39, 0.81],
  [2.18, 0.615, 0.34, 0.6, 0.45, 0.33, 0.12, 0.18],
  [2.46, 0.615, 0.34, 0.62, 0.45, -0.099, 0, 0.08],
  [2.64, 0.615, 0.34, 0.55, 0.45, 0, 0, 0.22],
  [3.06, 0.615, 0.34, 0.21, 0.45, 0, 0, 0.06],
  [3.39, 0.235, 0.377, 0.32, 0.29, -0.035, 0, 0],
  [3.64, 0.255, 0.367, 0.22, 0.18, 0, 0, 0],
].map(([time, width, height, lightX, lightY, pullX, pullY, pulse]) => ({
  time,
  width,
  height,
  lightX,
  lightY,
  pullX,
  pullY,
  pulse,
}));
let engine = null,
  mode = 0,
  choice = 1,
  bg = 0,
  drag = null,
  frame = 0,
  playing = false,
  start = 0,
  update = 0,
  prev = 0;
const now = { ...presets[1], lightX: 0.28, lightY: 0.19, pullX: 0, pullY: 0, pulse: 0 };
const target = { ...now },
  speeds = {};
function draw() {
  const m = material({ ...props, ...(mode ? sampleFrame(frame, 60, keys) : now) });
  if (engine) engine.draw(m);
  else {
    Object.assign(basic.style, {
      width: m.width * 100 + '%',
      height: m.height * 100 + '%',
      top: '50%',
      left: '50%',
      borderRadius: (m.round * Math.min(m.width * stage.clientWidth, m.height * stage.clientHeight)) / 2 + 'px',
      backdropFilter: 'blur(' + m.frost * 18 + 'px)',
      opacity: 0.5 + 0.5 * m.shine,
    });
  }
  if (mode) {
    $('frame').value = frame;
    $('counter').textContent = String(frame).padStart(3, '0') + ' / 239';
  }
}
function load() {
  try {
    engine = createGlass(canvas);
    engine.setSource(source);
    basic.hidden = true;
    canvas.hidden = false;
    $('notice').textContent = 'WebGL 2 · Local texture';
  } catch (e) {
    engine = null;
    basic.hidden = false;
    canvas.hidden = true;
    $('notice').textContent = 'CSS preview · refraction unavailable';
  }
  for (const field of ['depth', 'dispersion', 'zoom']) controls[field].input.disabled = !engine;
  draw();
}
function refresh(mode, image) {
  bg = mode;
  paint(source, bg, image);
  scenes.forEach((s, j) => agree(s, bg === j));
  $('label').textContent = ['01  /  AFTERGLOW', '02  /  BLUEPRINT', '03  /  YOUR IMAGE'][bg];
  if (engine) engine.setSource(source);
  draw();
}
function step(t) {
  update = 0;
  const dt = Math.max(0, Math.min(0.05, (t - prev) * 0.001 || 0.016));
  prev = t;
  let active = false;
  if (mode) {
    if (playing) {
      // A queued frame can have a timestamp just before the Play event.
      frame = Math.max(frame, Math.min(239, Math.floor((t - start) * 0.06)));
      if (frame >= 239) pause();
      else active = true;
    }
  } else {
    for (const k in now) {
      const [x, v] = spring(now[k], speeds[k] || 0, target[k], dt, k.startsWith('light') ? 19 : 22, 0.62);
      const atRest = reduce.matches || Math.abs(x - target[k]) + Math.abs(v) < 0.0005;
      now[k] = atRest ? target[k] : x;
      speeds[k] = atRest ? 0 : v;
      if (!atRest) active = true;
    }
  }
  draw();
  if (active) request();
}
function request() {
  if (!update) update = requestAnimationFrame(step);
}
function shape(i) {
  choice = i;
  forms.forEach((b, j) => agree(b, i === j));
  Object.assign(target, presets[i]);
  $('shape').textContent = forms[i].textContent;
  request();
}
function pause() {
  playing = false;
  $('play').textContent = frame === 239 ? 'Replay' : 'Play';
}
function select(m) {
  pause();
  mode = m;
  agree($('web'), !m);
  agree($('motion'), !!m);
  $('motionbar').hidden = !m;
  $('shapeRow').hidden = !!m;
  $('info').textContent = m
    ? 'Scrub to any frame. The shape and light are evaluated at 60 fps.'
    : 'Move the light with your pointer. Switch shapes to see the edges settle.';
  $('shape').textContent = m ? 'Shape study' : forms[choice].textContent;
  $('tip').textContent = m ? '4 seconds  ·  240 frames' : 'Drag the edge to stretch the glass.';
  stage.style.cursor = m ? 'default' : 'grab';
  if (m) frame = 0;
  request();
}
function handle(e) {
  if (mode) return;
  const box = stage.getBoundingClientRect(),
    x = (e.clientX - box.left) / box.width,
    y = (e.clientY - box.top) / box.height;
  Object.assign(target, { lightX: x, lightY: y });
  if (drag) {
    target.pullX = Math.tanh((x - drag[0]) * 7);
    target.pullY = Math.tanh((y - drag[1]) * 5);
  }
  request();
}
function up() {
  drag = null;
  Object.assign(target, { pullX: 0, pullY: 0, pulse: 0 });
  request();
}
stage.onpointerdown = (e) => {
  if (mode) return;
  stage.setPointerCapture(e.pointerId);
  handle(e);
  drag = [target.lightX, target.lightY];
  target.pulse = 0.64;
};
stage.onpointermove = handle;
stage.onlostpointercapture = up;
stage.onpointercancel = up;
stage.onpointerleave = () => {
  if (!drag) {
    target.lightX = 0.28;
    target.lightY = 0.19;
    request();
  }
};
$('frame').oninput = (e) => {
  frame = +e.target.value;
  pause();
  draw();
};
$('play').onclick = () => {
  if (playing) return pause();
  if (frame === 239) frame = 0;
  playing = true;
  start = performance.now() - (frame * 1000) / 60;
  $('play').textContent = 'Pause';
  request();
};
$('web').onclick = () => select(0);
$('motion').onclick = () => select(1);
for (const [k, label] of Object.entries({
  depth: 'Refraction',
  frost: 'Frost',
  dispersion: 'Dispersion',
  shine: 'Edge light',
  zoom: 'Magnification',
})) {
  const wrap = document.createElement('label');
  wrap.innerHTML =
    '<span class="row">' +
    label +
    '<output></output></span><input type="range" min="0" max="100" step="1" aria-label="' +
    label +
    '">';
  const input = wrap.querySelector('input'),
    output = wrap.querySelector('output');
  const set = (v) => {
    props[k] = v;
    input.value = Math.round(v * 100);
    output.textContent = v.toFixed(2);
  };
  input.oninput = () => {
    set(+input.value / 100);
    draw();
  };
  set(first[k]);
  controls[k] = { set, input };
  $('properties').append(wrap);
}
forms.forEach((b, i) => (b.onclick = () => shape(i)));
scenes.forEach((b, i) => (b.onclick = () => refresh(i)));
$('reset').onclick = () => {
  for (const k in first) controls[k].set(first[k]);
  up();
  shape(1);
  select(0);
  refresh(0);
};
$('upload').onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const img = await createImageBitmap(file);
    refresh(2, img);
    img.close();
  } catch (error) {
    $('notice').textContent = 'Could not load this image. Choose a PNG, WebP or JPEG.';
  }
  e.target.value = '';
};
canvas.onwebglcontextlost = (e) => {
  e.preventDefault();
  engine = null;
  canvas.hidden = true;
  basic.hidden = false;
  $('notice').textContent = 'CSS preview · recovering GPU context';
  draw();
};
canvas.onwebglcontextrestored = load;
source.width = canvas.width = 1440;
source.height = canvas.height = 1000;
paint(source, 0);
load();
