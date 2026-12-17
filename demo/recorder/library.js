const backgrounds = {
  night: 'radial-gradient(ellipse at 46% 50%,#212449,#181c39 75%)',
  day: 'radial-gradient(ellipse at 50% 48%,#b9babf,#94989f)',
  mist: 'radial-gradient(ellipse at 17% 109%,#95a9aa66,transparent 70%),linear-gradient(172deg,#182733 6%,#213440 37%,#516971 66%,#708589 98%)',
  pearl:
    'radial-gradient(ellipse at 50% 74%,#c8cfdf88,transparent 50%),linear-gradient(140deg,#e9eaf0,#fafafd 47%,#eff0f6 85%)',
  orchid:
    'radial-gradient(ellipse at 20% 8%,#ffd7b2,transparent 56%),linear-gradient(143deg,#ffa38c,#ea6685 40%,#a452b2 70%,#70337f)',
  sky: 'radial-gradient(ellipse at 95% 85%,#6dddff 2%,transparent 55%),linear-gradient(150deg,#001e8d 3%,#2e75ea 42%,#a2c3ff 56%,#4082ed 59%,#033795)',
  sea: 'radial-gradient(ellipse at 10% 92%,#70ece6,transparent 51%),linear-gradient(137deg,#245c75,#1d7ca0 40%,#084468 68%,#1a336f)',
  mint: 'radial-gradient(ellipse at 7% 84%,#9bd2c9,transparent 65%),linear-gradient(160deg,#ecffed,#d7f8eb 46%,#81c9ba)',
  sand: 'radial-gradient(ellipse at 87% 90%,#fdab98,transparent 60%),linear-gradient(130deg,#f9dbbe,#fff1cd 62%,#ff9e93)',
  plum: 'radial-gradient(circle at 40% 64%,#ac80d7,transparent 49%),linear-gradient(140deg,#302452,#693585 60%,#332d75)',
  coast:
    'radial-gradient(circle at 70% 35%,#ffdfa1,transparent 25%),linear-gradient(167deg,#6e548d,#f39181 45%,#de5467 46%,#30487d 66%,#182b51)',
  aurora:
    'radial-gradient(ellipse at 80% 100%,#9b65dccc,transparent 60%),linear-gradient(144deg,#191757,#2e1c7e 23%,#009cb7 48%,#4a55a1 56%,#1b5776)',
  cloud:
    'radial-gradient(ellipse at 33% 80%,#c6ddff,transparent 60%),linear-gradient(127deg,#fbfcfe,#e6ebff 45%,#ebd7f6)',
  space:
    'radial-gradient(ellipse at 20% 0%,#333255,transparent 68%),linear-gradient(155deg,#10112a,#222042 70%,#0c0d26)',
  azure: 'linear-gradient(151deg,#80c3ff 9%,#7081fd 36%,#eff8ff 53%,#614cf3 55%,#230f9e 86%)',
  lagoon: 'linear-gradient(158deg,#d9fcf7,#63c4db 31%,#338abc 59%,#10588a 77%,#5fbcce)',
  purple: 'linear-gradient(140deg,#451971,#8a5bcd 40%,#e6a3fc 78%,#fbb5df)',
  iris: 'linear-gradient(149deg,#523bff,#87deff 25%,#fbc9ff 36%,#9b54fc 39%,#3443fa 57%,#1315b2 61%,#53bdff 86%)',
  light: '#f5f5f7',
  dark: '#202025',
};
const studies = [
  { id: 'recorder', name: 'Glass Recorder', group: 'Components', scene: 'iris' },
  { id: 'lens', name: 'Optical Lens', group: 'Materials', scene: 'sky' },
  { id: 'panel', name: 'Glass Panel', group: 'Materials', scene: 'sky' },
];
const entries = [...glassCatalog.slice(0, 4), studies[0], ...glassCatalog.slice(4), ...studies.slice(1)];
const groups = [
  'library',
  'components',
  'text-animations',
  'animations',
  'transitions',
  'scroll-animations',
  'materials',
];
let group = 'library',
  surround = 0,
  currentId = '',
  savedScroll = 0;
function setupCatalogue() {
  const cards = elem('cards');
  for (const item of entries) {
    const a = document.createElement('a');
    a.href = '#' + item.id;
    a.className = 'entry';
    a.innerHTML =
      '<span class="previewBox"><span class="mini" inert aria-hidden="true"></span></span><span class="row"><span></span><svg aria-hidden="true"><use href="#i-chev"/></svg></span>';
    a.querySelector('.row span').textContent = item.name;
    const preview = a.querySelector('.previewBox'),
      mini = a.querySelector('.mini');
    preview.style.background = backgrounds[item.scene];
    cards.append(a);
    if (item.render) mountControl(mini, item, { thumbnail: true, motion: false });
    else {
      // Snapshot the actual optics without keeping three extra WebGL contexts.
      player.setMode(studies.indexOf(item));
      const thumb = document.createElement('canvas');
      thumb.width = 720;
      thumb.height = 540;
      const ctx = thumb.getContext('2d');
      for (const name of ['source', 'surface', 'ink']) {
        const layer = elem('stage').querySelector('[data-glass="' + name + '"]');
        if (layer.style.display !== 'none') ctx.drawImage(layer, 0, 0, 720, 540);
      }
      mini.append(thumb);
    }
  }
  player.setMode(0);
}
function filterCards() {
  const query = elem('find').value.trim().toLowerCase();
  let count = 0;
  entries.forEach(({ name, group: category }, i) => {
    const match =
      (group === 'library' || category.toLowerCase().replaceAll(' ', '-') === group) &&
      (name + ' ' + category).toLowerCase().includes(query);
    elem('cards').children[i].hidden = !match;
    if (match) count++;
  });
  for (const a of document.querySelectorAll('.groups a')) {
    if (a.hash === '#' + group) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  elem('noMatches').hidden = count > 0;
  elem('notice').textContent = count + ' of ' + entries.length + ' items';
}
elem('find').oninput = filterCards;
elem('clear').onclick = () => {
  elem('find').value = '';
  filterCards();
  elem('find').focus();
};
elem('library').addEventListener('click', () => {
  elem('find').value = '';
  savedScroll = 0;
  filterCards();
});
const optionNames = {
  gpu: 'WebGL lens',
  damping: 'Spring damping',
  duration: 'Duration',
  stagger: 'Stagger',
  reverse: 'Reverse',
  curve: 'Easing',
  from: 'Opening scene',
  to: 'Closing scene',
  pages: 'Number of pages',
  required: 'Required',
  email: 'Email validation',
  hrefs: 'Link URLs, separated by commas',
  offLabel: 'Off label',
  onLabel: 'On label',
  label: 'Label',
  message: 'Message',
  items: 'Items, separated by commas',
  heading: 'Heading',
  confirm: 'Confirm label',
  eyebrow: 'Eyebrow',
  placeholder: 'Placeholder',
  timeout: 'Dismiss after (ms)',
  value: 'Initial value',
  opacity: 'Glass tint',
  blur: 'Frost',
  refraction: 'Refraction',
  thickness: 'Rim thickness',
  highlights: 'Highlights',
  motion: 'Motion',
  loop: 'Loop',
  light: 'Dark text',
  scale: 'Size',
  speed: 'Speed',
  disabled: 'Disabled',
};
const scales = {
  damping: [49, 88, 1],
  duration: [400, 8000, 50],
  stagger: [0, 180, 2],
  pages: [2, 20, 1],
  opacity: [0, 65, 1],
  blur: [0, 28, 1],
  scale: [55, 120, 1],
  speed: [0.5, 2, 0.1],
  thickness: [30, 220, 1],
  highlights: [0, 100, 1],
  refraction: [0, 100, 1],
  timeout: [0, 10000, 500],
};
function scene() {
  const wrap = elem('liveScene');
  wrap.style.background = backgrounds[[widgetItem.scene, 'light', 'dark', 'iris'][surround]];
  wrap.classList.toggle('work', surround === 0 && widgetItem.id === 'toggle');
  active('surround', surround);
}
choices('surround').forEach(
  (button, i) =>
    (button.onclick = () => {
      surround = i;
      scene();
    }),
);
elem('replay').onclick = () => widgetApi?.replay();
function setWidget(k, v) {
  widgetProps[k] = v;
  widgetApi.update({ [k]: v });
  if (widgetItem.id === 'toggle' && k === 'value') scene();
  if (k === 'gpu' || k === 'motion') updateSupport();
  if (coding) showCode();
}
function makeField(k, into) {
  const v = widgetProps[k];
  const label = document.createElement('label');
  const input = document.createElement(k === 'curve' ? 'select' : 'input');
  input.id = 'option-' + k;
  let name = optionNames[k] || k;
  if (k === 'duration' && ['words', 'morph'].includes(widgetItem.id)) name = 'Time per phrase';
  if (k === 'duration' && widgetItem.group === 'Scroll Animations') name = 'Replay duration';
  if (k === 'items' && ['words', 'morph'].includes(widgetItem.id)) name = 'Phrases separated by , or ،';
  if (k === 'value' && ['navbar', 'select'].includes(widgetItem.id)) name = 'Selected item';
  if (k === 'value' && widgetItem.id === 'toggle') name = 'Work mode';
  if (k === 'value' && widgetItem.id === 'pagination') name = 'Current page';
  if (k === 'value' && widgetItem.id === 'search') name = 'Initial query';
  if (k === 'value' && widgetItem.id === 'accordion') name = 'Open';
  input.setAttribute('aria-label', name);
  if (k === 'curve') {
    label.className = 'text-field';
    for (const key of ['smooth', 'linear', 'expressive'])
      input.add(new Option(key[0].toUpperCase() + key.slice(1), key));
    input.value = v;
    input.onchange = () => setWidget(k, input.value);
    label.append(name, input);
  } else if (typeof v === 'boolean') {
    label.className = 'switch';
    input.type = 'checkbox';
    input.checked = v;
    label.append(name, input);
    input.onchange = () => setWidget(k, input.checked);
  } else if (typeof v === 'string') {
    label.className = 'text-field' + (['offLabel', 'onLabel'].includes(k) ? ' half' : '');
    input.type = 'text';
    input.dir = 'auto';
    input.maxLength = k === 'hrefs' ? 600 : k === 'message' || k === 'items' ? 160 : 64;
    input.value = v;
    label.append(name, input);
    input.oninput = () => {
      setWidget(k, input.value);
      if (k === 'items' && 'value' in widgetProps) {
        const bar = elem('option-value');
        bar.max = optionMax();
        bar.dispatchEvent(new Event('input'));
      }
    };
  } else {
    label.className = 'field';
    const caption = document.createElement('span'),
      out = document.createElement('output');
    caption.className = 'row';
    caption.append(name, out);
    input.type = 'range';
    [input.min, input.max, input.step] =
      scales[k] || (widgetProps.pages ? [1, widgetProps.pages, 1] : [0, optionMax(), 1]);
    input.value = v;
    label.append(caption, input);
    function refreshRange() {
      setRange(input);
      out.textContent =
        k === 'speed'
          ? +input.value + '×'
          : k === 'value' && widgetProps.items
            ? String(+input.value + 1)
            : input.value +
              (['stagger', 'duration'].includes(k)
                ? ' ms'
                : k === 'blur'
                  ? ' px'
                  : k === 'timeout' || widgetProps.pages
                    ? ''
                    : '%');
      input.setAttribute('aria-valuetext', out.textContent);
    }
    input.oninput = () => {
      refreshRange();
      setWidget(k, +input.value);
      if (k === 'pages') {
        const value = elem('option-value');
        value.max = input.value;
        value.dispatchEvent(new Event('input'));
      }
    };
    refreshRange();
  }
  elem(into).append(label);
}
function optionMax() {
  if (!('items' in widgetProps)) return 100;
  const n = widgetProps.items.split(/[,،]/).filter((v) => v.trim()).length;
  return Math.max(0, Math.min(n, widgetItem.id === 'navbar' ? 6 : n) - 1);
}
function updateSupport() {
  const shadow = widgetApi.element.shadowRoot;
  elem('scrub').disabled =
    widgetItem.group === 'Text Animations' && shadow.querySelector('.kit').hasAttribute('data-still');
  const optical =
    widgetItem.id === 'toggle' ? (shadow.querySelector('.gpu') ? ' · WebGL 2' : ' · CSS fallback') : '';
  elem('notice').textContent = 'Interactive · ' + widgetItem.group + optical;
}
matchMedia('(prefers-reduced-motion:reduce)').addEventListener('change', () => {
  if (widgetApi)
    queueMicrotask(() => {
      if (widgetApi) updateSupport();
    });
});
function setupWidget() {
  widgetApi?.dispose();
  const item = widgetItem;
  surround = 0;
  const useGlass = !['shimmer', 'scan', 'morph', 'reveal'].includes(item.id);
  const useLight = !['toggle', 'shimmer', 'glass-text', 'orbit', 'ripple', 'loader'].includes(item.id);
  widgetProps = { ...item.defaults };
  const knobs = useGlass
    ? ['opacity', 'blur', 'highlights', 'refraction', 'thickness', 'scale']
    : ['highlights', 'scale'];
  if (['reveal', 'morph'].includes(item.id)) knobs.unshift('blur');
  if (item.id === 'toggle') knobs.push('gpu');
  const switches = ['speed', 'motion'];
  if (useLight) switches.push('light');
  if ('loop' in widgetProps) switches.push('loop');
  const base = {
    opacity: 15,
    blur: 10,
    highlights: 85,
    refraction: 55,
    thickness: 100,
    scale: 100,
    speed: 1,
    motion: true,
    light: false,
  };
  for (const k of [...knobs, ...switches]) widgetProps[k] ??= base[k];
  for (const id of ['labels', 'materialFields', 'lightFields']) elem(id).replaceChildren();
  const customKeys = Object.keys(widgetProps).filter((k) => !knobs.includes(k) && !switches.includes(k));
  for (const k of customKeys)
    makeField(k, typeof widgetProps[k] === 'string' && k !== 'curve' ? 'labels' : 'lightFields');
  for (const k of knobs) makeField(k, 'materialFields');
  for (const k of switches) makeField(k, 'lightFields');
  const scrub = elem('scrub');
  elem('timeline').hidden = !('duration' in widgetProps);
  const sync = (p) => {
    scrub.value = Math.round(p * 1000);
    setRange(scrub);
    elem('percent').textContent = Math.round(p * 100) + '%';
    scrub.setAttribute('aria-valuetext', elem('percent').textContent);
  };
  sync(0);
  scrub.oninput = () => {
    const p = scrub.value / 1000;
    sync(p);
    widgetApi.seek(p);
  };
  widgetApi = mountControl(elem('widget'), item, {
    ...widgetProps,
    isPreview: true,
    onProgress(p) {
      if (item.id === 'toggle') elem('liveScene').style.setProperty('--day', p);
      else sync(p);
    },
    onChange(value) {
      if (!('value' in widgetProps)) return;
      const input = elem('option-value');
      if (input.type === 'checkbox') {
        input.checked = !!value;
        input.onchange();
      } else {
        input.value = value;
        input.oninput();
      }
    },
    onAction(value) {
      if (item.id === 'button' || item.id === 'card') toast(value + ' · Action');
      if (item.id === 'field') toast('Submitted');
      if (item.id === 'search') toast(value ? 'Search: ' + value : 'Enter a search term');
      if (item.id === 'modal') toast(value === 'confirm' ? 'Confirmed' : 'Cancelled');
    },
  });
  scene();
  elem('widgetHelp').textContent = item.help;
  elem('replay').lastChild.textContent =
    {
      toast: 'Show toast',
      toggle: 'Switch mode',
      modal: 'Open dialog',
      navbar: 'Next item',
      field: 'Focus',
      tooltip: 'Toggle tip',
      pagination: 'Next page',
    }[item.id] || 'Replay';
  if (coding) showCode();
}
elem('uiReset').onclick = () => {
  setupWidget();
  updateSupport();
};
function navigate(id) {
  closeMenus();
  fullscreen(false);
  if (!currentId && elem('catalogue').hidden === false) savedScroll = scrollY;
  if (currentId === 'recorder' || currentId === 'panel' || currentId === 'lens') player.pause();
  widgetApi?.dispose();
  widgetApi = null;
  widgetItem = null;
  elem('fullSource').open = false;
  elem('fullText').textContent = '';
  const item = entries.find((e) => e.id === id);
  elem('studio').hidden = !item;
  elem('catalogue').hidden = !!item;
  elem('footnote').textContent =
    id === 'recorder' ? 'Simulated input · No microphone access' : 'Built by Karar Haider';
  document.title = (item ? item.name + ' — ' : '') + 'K Liquid Glass Studio';
  if (!item) {
    group = groups.includes(id) ? id : 'library';
    filterCards();
    window.scrollTo(0, currentId ? savedScroll : 0);
    currentId = '';
    return;
  }
  currentId = id;
  elem('backLink').href = '#' + group;
  elem('title').textContent = item.name;
  elem('recorderAside').hidden = !!item.render;
  elem('uiAside').hidden = !item.render;
  elem('privacy').hidden = true;
  elem('copyTools').hidden = false;
  elem('snippet').textContent = '';
  elem('pose').open = false;
  if (item.render) {
    widgetItem = item;
    view(false);
    setupWidget();
    updateSupport();
  } else {
    selectSurface(studies.indexOf(item));
    elem('notice').textContent = webgl
      ? 'WebGL 2 · 60 fps timeline'
      : 'CSS fallback · Refraction unavailable';
  }
  window.scrollTo(0, 0);
}
setupCatalogue();
window.addEventListener('hashchange', () => navigate(location.hash.slice(1)));
navigate(location.hash.slice(1));
