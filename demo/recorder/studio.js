const elem = (id) => document.getElementById(id);
const choices = (id) => Array.from(elem(id).querySelectorAll('button'));
const active = (id, n) => choices(id).forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)));
const setRange = (bar) =>
  bar.style.setProperty('--p', (100 * (bar.value - bar.min)) / Math.max(1, bar.max - bar.min) + '%');
const titles = ['Glass Recorder', 'Optical Lens', 'Glass Panel'];
const labels = ['Iris', 'Velvet', 'Dusk', 'Grid', 'My image'];
let webgl,
  kind = 0,
  coding = false,
  format = 'react',
  custom = '',
  toastTimer,
  imageTicket = 0;
const fields = {};
const settings = { ...recorderDefaults };
let widgetItem = null,
  widgetProps = {},
  widgetApi;
function sync({ frame, playing, open, webgl: ready }) {
  elem('frame').value = frame;
  setRange(elem('frame'));
  const value = String(Math.floor(frame / 60)).padStart(2, '0') + ':' + String(frame % 60).padStart(2, '0');
  elem('time').textContent = value;
  elem('time').title = 'Frame ' + frame + ' of 239';
  elem('frame').setAttribute('aria-valuetext', 'Frame ' + frame + ' of 239');
  elem('playIcon').setAttribute('href', playing ? '#i-pause' : '#i-play');
  elem('playLabel').textContent = playing ? 'Pause' : 'Motion';
  elem('play').setAttribute('aria-label', playing ? 'Pause motion' : 'Play motion');
  elem('toggle').textContent = open ? 'Collapse' : 'Expand';
  if (webgl !== ready) {
    webgl = ready;
    elem('notice').textContent = webgl
      ? 'WebGL 2 · 60 fps timeline'
      : 'CSS fallback · Refraction unavailable';
  }
}
const player = mountSurface(elem('stage'), { autoPlay: false }, sync);
function toast(text) {
  clearTimeout(toastTimer);
  elem('toast').textContent = text;
  elem('toast').hidden = false;
  toastTimer = setTimeout(() => (elem('toast').hidden = true), 3000);
}
function update(patch) {
  Object.assign(settings, patch);
  // Autoplay is for the exported component. Editing never starts playback.
  player.update({ ...patch, autoPlay: false });
  if (coding) showCode();
}
const controls = {
  depth: 'Refraction',
  frost: 'Frost',
  thickness: 'Thickness',
  shine: 'Highlights',
  bevel: 'Bevel width',
  dispersion: 'Dispersion',
  reflection: 'Reflection',
  darken: 'Tint',
  response: 'Motion response',
  glowSpread: 'Glow spread',
  caustics: 'Caustics',
  adaptive: 'Adaptive light',
  ior: 'Index of refraction',
};
for (const [i, key] of Object.keys(controls).entries()) {
  const label = controls[key];
  const row = document.createElement('label');
  row.className = 'field';
  row.innerHTML =
    '<span class="row">' +
    label +
    '<output></output></span><input type="range" min="0" max="100" aria-label="' +
    label +
    '">';
  const bar = row.querySelector('input'),
    out = row.querySelector('output');
  if (key === 'ior') {
    bar.min = 100;
    bar.max = 240;
  }
  fields[key] = (v) => {
    bar.value = Math.round(v * 100);
    setRange(bar);
    out.textContent = v.toFixed(2);
    bar.setAttribute('aria-valuetext', out.textContent);
  };
  fields[key](settings[key]);
  bar.oninput = () => {
    const v = +bar.value / 100;
    fields[key](v);
    active('skins', -1);
    update({ [key]: v });
  };
  elem(i < 4 ? 'knobs' : 'more').append(row);
}
function apply(i) {
  active('skins', i);
  for (const k in fields) fields[k](presets[i][k]);
  update(presets[i]);
}
choices('skins').forEach((b, i) => (b.onclick = () => apply(i)));
for (const key of [...flags, 'loop', 'autoPlay'])
  elem(key).onchange = () => {
    update({ [key]: elem(key).checked });
    elem('repeat').setAttribute('aria-pressed', settings.loop);
  };
elem('speed').onchange = (e) => update({ speed: +e.target.value });
elem('repeat').onclick = () => elem('loop').click();
elem('toggle').onclick = () => player.toggle();
elem('frame').oninput = (e) => player.seek(+e.target.value);
elem('play').onclick = () =>
  player.playing ? player.pause() : player.play(player.frame === 239 ? 0 : player.frame);
function poster(i) {
  active('choices', i);
  elem('backName').textContent = labels[i];
  elem('privacy').hidden = i !== 4 || kind !== 0;
  if (i !== 4) elem('include').checked = false;
  update({ backdrop: backdrops[i] || custom });
}
choices('choices').forEach((b, i) => {
  b.onclick = () => {
    imageTicket++;
    poster(i);
  };
  const c = b.querySelector('canvas');
  if (i === 0)
    c.getContext('2d').drawImage(
      elem('stage').querySelector('[data-glass="source"]'),
      0,
      0,
      c.width,
      c.height,
    );
  if (i === 2 || i === 3) paint(c, i - 2);
});
// The velvet texture is CPU generated. Let the first frame paint before the thumbnail.
requestAnimationFrame(() =>
  requestAnimationFrame(() => {
    const c = choices('choices')[1].querySelector('canvas');
    c.getContext('2d').drawImage(
      makeSet()({ offsetY: -25, lift: -31, sceneScale: 1.035 }),
      0,
      0,
      c.width,
      c.height,
    );
  }),
);
elem('file').onchange = async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const ticket = ++imageTicket;
  event.target.value = '';
  let image;
  try {
    image = await createImageBitmap(file);
    if (ticket !== imageTicket) return;
    const c = document.createElement('canvas');
    c.width = 1080;
    c.height = 810;
    const zoom = Math.max(c.width / image.width, c.height / image.height);
    c.getContext('2d').drawImage(
      image,
      (c.width - image.width * zoom) / 2,
      (c.height - image.height * zoom) / 2,
      image.width * zoom,
      image.height * zoom,
    );
    custom = c.toDataURL('image/png');
    elem('include').checked = false;
    elem('custom').hidden = false;
    elem('custom').querySelector('canvas').getContext('2d').drawImage(c, 0, 0, 240, 180);
    poster(4);
  } catch (error) {
    toast('Choose a readable PNG, JPEG or WebP.');
  } finally {
    image?.close();
  }
};
elem('include').onchange = () => {
  if (coding) showCode();
};
elem('reset').onclick = () => {
  imageTicket++;
  player.seek(90);
  for (const key of [...flags, 'autoPlay', 'loop']) elem(key).checked = true;
  elem('repeat').setAttribute('aria-pressed', 'true');
  elem('speed').value = '1';
  update(recorderDefaults);
  apply(0);
  poster(0);
};
function fullscreen(on) {
  elem('viewer').classList.toggle('full', on);
  elem('fullscreen').setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen');
  elem('fullscreen').title = on ? 'Exit full screen' : 'Full screen';
  elem('fullscreen')
    .querySelector('use')
    .setAttribute('href', on ? '#i-close' : '#i-expand');
  for (const el of document.querySelectorAll('header, .titlebar, aside, footer, .background, #privacy'))
    el.inert = on;
}
elem('fullscreen').onclick = () => fullscreen(!elem('viewer').classList.contains('full'));
function snapshot() {
  const output = player.output;
  const json = (v) => JSON.stringify(v, null, 2);
  const rig = elem('rig').checked;
  const header = rig ? "import {studioEnvironment} from './src/index.js';\n" : '';
  const lighting = (obj) => (rig ? obj + '.setEnvironment(studioEnvironment());\n' : '');
  if (kind === 0)
    return (
      header +
      "import {createRecorderSurface} from './src/recorder.js';\n\n// Two overlaid canvases at the same 4:3 aspect ratio.\nconst recorder = createRecorderSurface(glassCanvas, inkCanvas);\nrecorder.setSource(source);\n" +
      lighting('recorder') +
      'const pose = ' +
      json(output.pose) +
      ';\nrecorder.draw(pose);\n// Drive pose.level with your own input in [0, 1].\n// recorder.dispose() on unmount.'
    );
  return (
    header +
    "import {createGlass} from './src/index.js';\n\nconst surface = createGlass(glassCanvas);\nsurface.setSource(source);\n" +
    lighting('surface') +
    'surface.drawLayers(' +
    json(output.layers) +
    ');\n// Add labels on a separate layer.\n// surface.dispose() on unmount.'
  );
}

const formats = ['react', 'js', 'html'];
const allowed = () => settings.backdrop !== custom || elem('include').checked;
function payload() {
  if (widgetItem) return widgetExport(format, widgetItem, widgetProps, recorderBundle, backgrounds);
  if (kind !== 0 || !allowed()) return null;
  return makeExport(format, { ...settings, startFrame: player.frame }, recorderBundle);
}
const formatText = [
  'Save this file alongside your React app. It includes your settings, animation and styles. Render <GlassRecorder /> or override its props below.',
  'Save this ES module next to your entry script, then use the example below. No packages required.',
  'Open this file directly in a browser, or embed it alongside your page using the example below.',
];
function showCode() {
  const data = payload();
  for (const id of ['formats', 'filename', 'download', 'fileActions', 'usageTitle', 'usage', 'fullSource'])
    elem(id).hidden = !data;
  elem('usageTitle').parentElement.hidden = !data;
  elem('filename').parentElement.hidden = !data;
  elem('install').hidden = !data?.install;
  elem('pose').hidden = !!widgetItem;
  if (!widgetItem && kind !== 0) elem('pose').open = true;
  elem('snippet').textContent = widgetItem ? '' : snapshot();
  elem('hint').textContent = widgetItem
    ? format === 'react'
      ? 'Save ' +
        data.file +
        ' next to your React app. Render <' +
        widgetItem.name.replaceAll(' ', '') +
        ' /> or use the configured example below.'
      : formatText[formats.indexOf(format)]
    : kind
      ? 'This material study exports one pose. Select Glass Recorder for the interactive component.'
      : !data
        ? 'Select a built-in background or enable image export below.'
        : formatText[formats.indexOf(format)];
  elem('usage').textContent = data?.usage || '';
  elem('filename').textContent = data?.file || '';
  elem('fullText').textContent = data && elem('fullSource').open ? data.source : '';
}
elem('fullSource').ontoggle = () => {
  if (coding) showCode();
};
function view(code) {
  if (code) player.pause();
  coding = code;
  active('view', code ? 1 : 0);
  elem('visual').hidden = code || !!widgetItem;
  elem('widgetView').hidden = code || !widgetItem;
  elem('codePane').hidden = !code;
  if (code) showCode();
}
elem('preview').onclick = () => view(false);
elem('code').onclick = () => view(true);
choices('formats').forEach(
  (b, i) =>
    (b.onclick = () => {
      format = formats[i];
      active('formats', i);
      elem('target').textContent = b.textContent;
      elem('aiMenu').querySelector('[data-copy=install]').hidden = i !== 0;
      showCode();
    }),
);
function selectSurface(i) {
  kind = i;
  elem('pose').open = i !== 0;
  elem('title').textContent = titles[i];
  elem('inner').parentElement.hidden = i !== 0;
  elem('glyph').parentElement.hidden = i === 1;
  elem('autoPlay').parentElement.hidden = i !== 0;
  elem('copyTools').hidden = i !== 0;
  elem('privacy').hidden = i !== 0 || settings.backdrop !== custom;
  player.setMode(i);
  view(false);
  closeMenus();
}
function closeMenus() {
  for (const id of ['ai']) {
    elem(id).setAttribute('aria-expanded', 'false');
    elem(elem(id).getAttribute('aria-controls')).hidden = true;
  }
}
for (const id of ['ai'])
  elem(id).onclick = () => {
    const menu = elem(elem(id).getAttribute('aria-controls'));
    const open = menu.hidden;
    closeMenus();
    if (open) {
      if (id === 'ai' && player.playing) player.pause();
      elem(id).setAttribute('aria-expanded', 'true');
      menu.hidden = false;
    }
  };
document.addEventListener('click', (e) => {
  if (!e.target.closest('.anchor')) closeMenus();
});
document.addEventListener('focusin', (e) => {
  if (!e.target.closest('.anchor')) closeMenus();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (elem('viewer').classList.contains('full')) fullscreen(false);
    document.querySelector('.anchor button[aria-expanded=true]')?.focus();
    closeMenus();
  }
});
function dialog(text) {
  elem('manual').hidden = !text;
  elem('instructions').hidden = !!text;
  elem('dialogTitle').textContent = text ? 'Copy manually' : 'Studio guide';
  elem('dialog').showModal();
  if (text) {
    const box = elem('manual').querySelector('textarea');
    box.value = text;
    box.focus();
    box.select();
  }
}
elem('docs').onclick = () => dialog();
elem('close').onclick = () => elem('dialog').close();
elem('dialog').onclose = () => {
  elem('manual').querySelector('textarea').value = '';
};
function privacyWarning() {
  toast('Choose a built-in background or enable image export.');
  elem('include').focus();
}
async function copy(key) {
  const fromMenu = !elem('aiMenu').hidden;
  closeMenus();
  if (fromMenu) elem('ai').focus();
  if (!widgetItem && key !== 'snapshot' && !allowed()) return privacyWarning();
  const text = key === 'snapshot' ? snapshot() : payload()?.[key];
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    toast(
      {
        source: 'Component source copied',
        usage: 'Configured code copied',
        prompt: 'Prompt copied',
        install: 'Install command copied',
        snapshot: 'Pose copied',
      }[key],
    );
  } catch (error) {
    dialog(text);
  }
}
for (const b of document.querySelectorAll('[data-copy]')) b.onclick = () => copy(b.dataset.copy);
elem('download').onclick = () => {
  const data = payload();
  if (!data) return privacyWarning();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([data.source], { type: format === 'html' ? 'text/html' : 'text/javascript' }),
  );
  a.download = data.file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};
