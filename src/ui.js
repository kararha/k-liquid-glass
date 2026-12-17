// One DOM material for the web controls. Each instance owns its shadow tree,
// event handlers, timers, and animation state. Nothing is installed globally.
export function mountControl(host, item, initial = {}) {
  const root = document.createElement('div');
  root.dataset.glass = item.id;
  root.style.cssText = 'display:inline-grid;vertical-align:middle;max-width:100%;min-width:0';
  const tree = root.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent =
    `
    :host { color-scheme:normal }
    * { box-sizing:border-box }
    .kit[data-still] *,.kit[data-still] *:before,.kit[data-still] *:after {transition:none!important;animation:none!important}
    .kit { font:400 calc(var(--glass-unit,16px)*var(--scale))/1.25 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
      color:var(--fg);position:relative;max-width:100%;min-width:0;display:grid;place-items:center;
      --shine:rgb(255 255 255 / var(--gleam));--edge:calc(.081em * var(--rim));--face:rgb(255 255 255 / var(--tint));
      --fg:white;--shadow:rgb(9 18 52 / .24);--ink:rgb(7 18 41 / .17);--mx:40%;--my:0% }
    .kit.light { --fg:#303746;--shadow:rgb(44 65 101 / .22);--ink:rgb(43 62 91 / .23);color-scheme:light }
    .kit.dark {color-scheme:dark}
    button,input,select,textarea {color:inherit;font:inherit;letter-spacing:inherit;outline-offset:5px}
    button,select,summary {cursor:pointer;touch-action:manipulation}
    button {padding:0;border:none;background:none;display:inline-flex;align-items:center;justify-content:center}
    button:disabled{cursor:default;opacity:.5}
    :focus-visible {outline:max(2px,.09em) solid #338dff;outline-offset:5px}
    svg {display:block;width:1.16em;height:1.16em;flex-shrink:0;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
    .glass {
      position:relative;isolation:isolate;border-radius:var(--radius,1.1em);
      background:radial-gradient(ellipse 54% 83% at var(--mx) var(--my),rgb(255 255 255 / calc(var(--gleam)*.21)),transparent),
         linear-gradient(160deg,rgb(255 255 255 / calc(var(--tint) + .08)),transparent 53%,var(--face)),var(--face);
      -webkit-backdrop-filter:blur(var(--blur)) saturate(145%);
      backdrop-filter:blur(var(--blur)) saturate(145%) var(--warp, );
      box-shadow:0 .8em 1.4em -.58em var(--shadow),0 .08em .21em #09143324,
          inset .05em .1em .28em #ffffff63,inset -.06em -.11em .32em #ffffff75,
          inset 0 -.29em .66em -.25em var(--ink);
    }
    .glass:before {content:"";pointer-events:none;position:absolute;inset:0;border-radius:inherit;padding:max(1px,var(--edge));
      background:linear-gradient(142deg,transparent 4%,var(--shine) 14%,transparent 29%,transparent 70%,var(--shine) 90%,transparent),
        linear-gradient(178deg,var(--shine),#ffffff14 30%,var(--ink) 55%,var(--shine));
      -webkit-mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);
      -webkit-mask-composite:xor;mask-composite:exclude;z-index:2}
    .press {transition:transform var(--quick) ease,filter var(--quick)}
    .press:hover {filter:brightness(1.06);transform:translateY(-.055em)}
    .press:active {transform:scale(.94)}
    [hidden]{display:none!important}
    [dir=rtl]{letter-spacing:normal!important}
    :where(.kit, .kit *) {min-width:0}
    .clip{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;min-width:0}
    @media(prefers-reduced-motion:reduce){*,*:before,*:after{transition:none!important;animation:none!important}}
    ` + item.css;
  const box = document.createElement('div');
  tree.append(style, box);
  host.append(root);
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  let props = { ...initial },
    mounted,
    abort,
    disposed = false;
  const defaults = {
    hideTrigger: false,
    isPreview: false,
    thumbnail: false,
    blur: 10,
    highlights: 85,
    thickness: 100,
    opacity: 15,
    scale: 100,
    speed: 1,
    motion: true,
    light: false,
    refraction: 55,
    ...item.defaults,
  };
  const colorKeys = [
    'blur',
    'highlights',
    'thickness',
    'opacity',
    'scale',
    'speed',
    'motion',
    'light',
    'refraction',
    'damping',
  ];
  const opt = { ...defaults };
  const bounded = (n, min, max) => (Number.isFinite(+n) ? Math.min(max, Math.max(min, +n)) : min);
  function parameters() {
    for (const key of Object.keys(defaults)) opt[key] = props[key] ?? defaults[key];
    for (const key of ['refraction', 'highlights', 'opacity']) opt[key] = bounded(opt[key], 0, 100);
    opt.thickness = bounded(opt.thickness, 0, 240);
    opt.blur = bounded(opt.blur, 0, 32);
    opt.speed = bounded(opt.speed, 0.25, 3);
    box.className = 'kit ' + (opt.light ? 'light' : 'dark');
    const moving = opt.motion && !reduce.matches;
    const css = {
      blur: bounded(opt.blur, 0, 32) + 'px',
      gleam: bounded(opt.highlights, 0, 100) / 100,
      tint: bounded(opt.opacity, 0, 85) / 100,
      rim: bounded(opt.thickness, 0, 240) / 100,
      scale: bounded(opt.scale, 50, 155) / 100,
      quick: moving ? 180 / opt.speed + 'ms' : '0ms',
      ease: moving ? 560 / opt.speed + 'ms' : '0ms',
      rate: 1 / opt.speed,
    };
    for (const [k, v] of Object.entries(css)) box.style.setProperty('--' + k, v);
    box.toggleAttribute('data-still', !moving);
    if (!moving) for (const a of box.getAnimations?.({ subtree: true }) || []) a.cancel();
  }
  const send = (value, type = 'change') => {
    if (disposed) return;
    if (type === 'change' && 'value' in defaults) props.value = value;
    root.dispatchEvent(new CustomEvent('glass-' + type, { bubbles: true, composed: true, detail: value }));
    props[type === 'action' ? 'onAction' : 'onChange']?.(value);
  };
  const $ = (s) => box.querySelector(s);
  function render() {
    abort?.abort();
    mounted?.dispose?.();
    abort = new AbortController();
    const signal = abort.signal;
    const listen = (el, event, fn) => el.addEventListener(event, fn, { signal });
    box.replaceChildren();
    parameters();
    const animate = (el, frames, duration = 570, extra = {}) => {
      if (box.hasAttribute('data-still') || !el.animate) return;
      return el.animate(frames, {
        duration: duration / opt.speed,
        easing: 'cubic-bezier(.22,.7,.16,1)',
        ...extra,
      });
    };
    // Only library templates enter innerHTML. Labels are always inserted as text.
    const text = (sel, label) => {
      const el = $(sel);
      el.textContent = label;
      el.dir = 'auto';
      return el;
    };
    const icon = (path) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + path + '</svg>';
    const progress = (value) => {
      if (!disposed) props.onProgress?.(value);
    };
    mounted =
      item.render({ item, progress, box, $, o: opt, send, text, icon, animate, listen, signal }) || {};
    listen(box, 'pointermove', (e) => {
      if (box.hasAttribute('data-still')) return;
      const r = box.getBoundingClientRect();
      box.style.setProperty('--mx', (100 * (e.clientX - r.left)) / r.width + '%');
      box.style.setProperty('--my', (100 * (e.clientY - r.top)) / r.height + '%');
    });
    listen(box, 'pointerleave', () => {
      box.style.removeProperty('--mx');
      box.style.removeProperty('--my');
    });
    const surfaces = box.querySelectorAll('.glass,[data-lens]');
    if (
      surfaces.length &&
      typeof ResizeObserver !== 'undefined' &&
      CSS.supports('backdrop-filter', 'url(#glass)') &&
      !props.thumbnail
    ) {
      surfaces.forEach((surface, index) => mountBevel(tree, surface, opt, signal, index));
    }
  }
  function update(patch) {
    if (disposed) return;
    const keys = Object.keys(patch).filter((k) => props[k] !== patch[k]);
    props = { ...props, ...patch };
    if (keys.some((k) => k in defaults && !colorKeys.includes(k) && !(k === 'value' && mounted.setValue))) {
      render();
      return;
    }
    parameters();
    if (keys.includes('value')) mounted.setValue?.(opt.value);
    if (keys.includes('refraction'))
      box
        .querySelectorAll('feDisplacementMap')
        .forEach((el) => el.setAttribute('scale', opt.refraction * Number(el.dataset.power)));
    if (keys.length) mounted.refresh?.(keys);
    // Replaying an interactive control can change its value or open a dialog.
    if (item.group !== 'Components' && keys.some((k) => ['motion', 'speed', 'blur'].includes(k)))
      mounted.replay?.();
  }
  function preference() {
    parameters();
    mounted.refresh?.(['motion']);
    if (item.group !== 'Components') mounted.replay?.();
  }
  reduce.addEventListener('change', preference);
  render();
  return {
    update,
    element: root,
    setContent(name, node) {
      if (disposed) return;
      const slot = Array.from(box.querySelectorAll('slot')).find((s) => s.name === name);
      if (!slot) throw new RangeError('Unknown glass slot ' + name);
      const previous = Array.from(root.children).find((el) => el.slot === name);
      if (node != null && (!(node instanceof Element) || node.contains(root)))
        throw new TypeError('Expected a content element');
      previous?.remove();
      if (node != null) {
        node.slot = name;
        root.append(node);
      }
    },
    replay: () => {
      if (!disposed) mounted.replay?.();
    },
    seek(value) {
      if (
        disposed ||
        (box.hasAttribute('data-still') && !['Transitions', 'Scroll Animations'].includes(item.group))
      )
        return;
      const p = bounded(value, 0, 1);
      if (mounted.seek) return mounted.seek(p);
      const tracks = box.getAnimations({ subtree: true });
      const total = Math.max(
        0,
        ...tracks.map((a) => {
          const t = a.effect.getTiming();
          return t.duration + t.delay;
        }),
      );
      tracks.forEach((a) => {
        a.pause();
        a.currentTime = p * total;
      });
    },
    show: () => mounted.show?.(),
    dismiss: () => mounted.dismiss?.(),
    dispose() {
      if (disposed) return;
      disposed = true;
      abort.abort();
      mounted.dispose?.();
      reduce.removeEventListener('change', preference);
      root.remove();
    },
  };
}

// A signed distance field yields an inward displacement along a rounded lip.
// Browsers without SVG backdrop filters keep the CSS blur and specular rim.
function mountBevel(tree, surface, opt, signal, index) {
  const ns = 'http://www.w3.org/2000/svg';
  const el = (name) => document.createElementNS(ns, name);
  const svg = el('svg'),
    filter = el('filter'),
    map = el('feImage'),
    shift = el('feDisplacementMap');
  svg.style.cssText = 'width:0;height:0;position:absolute;overflow:hidden;pointer-events:none';
  svg.setAttribute('aria-hidden', 'true');
  filter.id = 'kg-bevel-' + index;
  const lens = surface.hasAttribute('data-lens');
  shift.dataset.power = lens ? '0.46' : '0.16';
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  for (const [k, v] of Object.entries({ x: 0, y: 0, width: '100%', height: '100%' }))
    filter.setAttribute(k, v);
  map.setAttribute('preserveAspectRatio', 'none');
  map.setAttribute('result', 'normal');
  for (const [k, v] of Object.entries({
    in: 'SourceGraphic',
    in2: 'normal',
    xChannelSelector: 'R',
    yChannelSelector: 'G',
    scale: Math.max(0, Math.min(100, opt.refraction)) * Number(shift.dataset.power),
  }))
    shift.setAttribute(k, v);
  filter.append(map, shift);
  svg.append(filter);
  tree.querySelector('.kit').append(svg);
  let queued = 0;
  function draw() {
    queued = 0;
    const w = surface.offsetWidth,
      h = surface.offsetHeight;
    if (!w || !h) return;
    const c = document.createElement('canvas');
    const s = Math.min(1, 540 / w, 320 / h);
    c.width = Math.max(1, Math.round(w * s));
    c.height = Math.max(1, Math.round(h * s));
    const ctx = c.getContext('2d'),
      pixels = ctx.createImageData(c.width, c.height);
    const radiusValue = getComputedStyle(surface).borderTopLeftRadius;
    const radius = Math.min(
      w / 2,
      h / 2,
      (parseFloat(radiusValue) || 0) * (radiusValue.endsWith('%') ? Math.min(w, h) / 100 : 1),
    );
    const lip = lens ? Math.min(w, h) * 0.47 : Math.max(4, Math.min(h * 0.23, 15));
    for (let y = 0, i = 0; y < c.height; y++)
      for (let x = 0; x < c.width; x++, i += 4) {
        const u = (x + 0.5) / s - w / 2,
          v = (y + 0.5) / s - h / 2;
        const a = Math.abs(u) - w / 2 + radius,
          b = Math.abs(v) - h / 2 + radius;
        const l = Math.hypot(Math.max(0, a), Math.max(0, b));
        const distance = radius - l - Math.min(Math.max(a, b), 0);
        const t = Math.min(1, Math.max(0, distance / lip));
        const strength = 122 * Math.pow(1 - t, lens ? 1.45 : 2);
        pixels.data[i] = 128 - strength * Math.sign(u) * (l ? Math.max(0, a) / l : Number(a > b));
        pixels.data[i + 1] = 128 - strength * Math.sign(v) * (l ? Math.max(0, b) / l : Number(a <= b));
        pixels.data[i + 3] = 255;
      }
    ctx.putImageData(pixels, 0, 0);
    map.setAttribute('href', c.toDataURL());
    surface.style.setProperty('--warp', 'url("#' + filter.id + '")');
  }
  const observer = new ResizeObserver(() => {
    if (!queued) queued = requestAnimationFrame(draw);
  });
  observer.observe(surface);
  signal.addEventListener(
    'abort',
    () => {
      observer.disconnect();
      cancelAnimationFrame(queued);
      svg.remove();
    },
    { once: true },
  );
}
