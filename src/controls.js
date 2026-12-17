import { transitions, scrollEffects } from './scenes.js';
import { typeEffects } from './type.js';
import { mountControl } from './ui.js';

import { spring } from './motion.js';
import { switchOptics } from './switch-optics.js';

function renderToggle({ box, $, o, icon, text, listen, send, item, progress, signal }) {
  box.innerHTML =
    '<button type="button" class="glass mode" role="switch"><span class="day"></span><span class="caption clip a"></span><span class="caption clip b"></span><span class="knob" data-lens>' +
    icon('<path d="M11 2A8.6 8.6 0 0 1 2 15.4 10.2 10.2 0 1 0 11 2"/>') +
    icon('<circle cx="12" cy="7" r="5"/><path d="M3 22a9 9 0 0 1 18 0"/>') +
    '</span></button>';
  text('.a', o.offLabel);
  text('.b', o.onLabel);
  const button = $('button'),
    ball = $('.knob');
  button.setAttribute('aria-label', o.offLabel + ' / ' + o.onLabel);
  const draw = o.gpu && !o.thumbnail && typeof ResizeObserver !== 'undefined' && item.shader(button, signal);
  let goal = +!!o.value,
    pos = goal,
    v = 0,
    start = goal,
    initialV = 0,
    origin,
    frame;
  const still = () => box.hasAttribute('data-still');
  function paint() {
    const day = Math.min(1, Math.max(0, pos)),
      x = 3.58 - 7.16 * pos;
    button.style.setProperty('--day', day);
    ball.style.transform = 'translateX(' + -7.16 * pos + 'em)';
    ball.style.setProperty('--glint', 45 + v * 5 + '%');
    if (draw) draw(x, day, o, v);
    progress(day);
  }
  function sample(fraction) {
    const p = Math.min(1, Math.max(0, fraction));
    // A soft pickup leaves the first and last velocities continuous on reversal.
    const seconds = p * 0.84;
    const t = seconds - 0.016 * Math.sin(Math.PI * Math.min(1, seconds / 0.405)) ** 2;
    const damping = Math.min(0.9, Math.max(0.49, o.damping / 100));
    [pos, v] = item.spring(start, initialV, goal, t, 8.95, damping);
    if (seconds < 0.405) v *= 1 - ((0.016 * Math.PI) / 0.405) * Math.sin((2 * Math.PI * seconds) / 0.405);
    if (p > 0.74) {
      const a = (p - 0.74) / 0.26,
        k = (1 - a) ** 2 * (1 + 2 * a);
      v = v * k - ((pos - goal) * 6 * a * (1 - a)) / (0.84 * 0.26);
      pos = goal + (pos - goal) * k;
    }
    paint();
  }
  function tick(now) {
    const p = ((now - origin) * o.speed) / 840;
    sample(p);
    if (p < 1 && !signal.aborted) frame = requestAnimationFrame(tick);
  }
  function setValue(value) {
    if (+!!value === goal) return;
    cancelAnimationFrame(frame);
    start = pos;
    initialV = v;
    goal = +!!value;
    button.setAttribute('aria-checked', String(!!goal));
    origin = performance.now();
    if (still()) sample(1);
    else frame = requestAnimationFrame(tick);
  }
  function replay() {
    setValue(!goal);
    send(!!goal);
  }
  button.setAttribute('aria-checked', String(!!goal));
  paint();
  listen(button, 'click', replay);
  return {
    setValue,
    replay,
    seek(p) {
      cancelAnimationFrame(frame);
      start = 1 - goal;
      initialV = 0;
      sample(p);
    },
    refresh(keys) {
      if (still()) {
        cancelAnimationFrame(frame);
        sample(1);
      } else if (keys.includes('speed') && pos !== goal) {
        cancelAnimationFrame(frame);
        start = pos;
        initialV = v;
        origin = performance.now();
        frame = requestAnimationFrame(tick);
      } else paint();
    },
    dispose() {
      cancelAnimationFrame(frame);
    },
  };
}

function renderNav({ box, $, o, listen, send, item, signal }) {
  const labels = String(o.items)
    .split(/[,،]/)
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, 6);
  if (!labels.length) labels.push('Home');
  box.innerHTML = '<nav class="glass" aria-label="Sections"><span class="indicator" data-lens></span></nav>';
  const nav = $('nav'),
    pill = $('.indicator');
  nav.style.width = Math.min(29, labels.length * 7.45) + 'em';
  if (labels.length > 2) nav.style.fontSize = Math.max(0.56, 2.2 / labels.length) + 'em';
  pill.style.width = 'calc((100% - .92em) / ' + labels.length + ')';
  let index;
  const links = labels.map((label, i) => {
    const link = document.createElement('a');
    link.textContent = label;
    link.dir = 'auto';
    link.title = label;
    link.className = 'clip';
    const href = String(o.hrefs).split(',')[i]?.trim();
    const real =
      !o.isPreview && typeof href === 'string' && /^(https?:\/\/|\/(?!\/)|\.{1,2}\/|#)/i.test(href);
    link.href = real ? href : '#';
    listen(link, 'click', (e) => {
      if (!real) e.preventDefault();
      select(i);
    });
    listen(link, 'keydown', (e) => {
      const at = {
        ArrowLeft: (i + labels.length - 1) % labels.length,
        ArrowRight: (i + 1) % labels.length,
        Home: 0,
        End: labels.length - 1,
      }[e.key];
      if (at != null) {
        e.preventDefault();
        links[at].focus();
        if (!real) select(at);
      }
    });
    nav.append(link);
    return link;
  });
  let frame,
    pos,
    velocity = 0;
  const still = () => box.hasAttribute('data-still');
  function place() {
    pill.style.transform =
      'translateX(' +
      pos * 100 +
      '%) scale(' +
      (1 + Math.min(0.092, Math.abs(velocity) * 0.013)) +
      ',' +
      (1 - Math.min(0.08, Math.abs(velocity) * 0.011)) +
      ')';
    nav.style.setProperty('--at', ((pos + 0.5) / labels.length) * 100 + '%');
  }
  function settle() {
    cancelAnimationFrame(frame);
    pos = index;
    velocity = 0;
    place();
  }
  function setValue(v) {
    const next = Math.min(labels.length - 1, Math.max(0, Math.round(+v) || 0));
    if (index === next) return;
    index = next;
    if (pos == null || still()) settle();
    else {
      cancelAnimationFrame(frame);
      const from = pos,
        speed = velocity,
        origin = performance.now();
      const tick = (now) => {
        const t = Math.max(0, ((now - origin) * o.speed) / 1000);
        if (t >= 0.64 || still()) return settle();
        [pos, velocity] = item.spring(from, speed, index, t, 13.8, 0.77);
        place();
        if (!signal.aborted) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    links.forEach((link, i) => {
      if (i === index) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }
  function select(i) {
    setValue(i);
    send(i);
  }
  setValue(o.value);
  return {
    setValue,
    replay: () => select((index + 1) % links.length),
    refresh() {
      if (still()) settle();
    },
    dispose() {
      cancelAnimationFrame(frame);
    },
  };
}

function renderButton({ box, $, o, text, send, animate, listen }) {
  box.innerHTML = '<button type="button" class="glass press"><span class="clip"></span><b></b></button>';
  const el = $('button');
  el.disabled = o.disabled;
  text('span', o.label);
  let bounce;
  function reset() {
    el.style.removeProperty('--rx');
    el.style.removeProperty('--ry');
  }
  listen(el, 'pointermove', (e) => {
    if (o.disabled || box.hasAttribute('data-still')) return;
    const r = box.getBoundingClientRect();
    el.style.setProperty('--rx', (0.5 - (e.clientY - r.top) / r.height) * 9 + 'deg');
    el.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5) * 9 + 'deg');
  });
  listen(el, 'pointerleave', reset);
  listen(el, 'pointercancel', reset);
  listen(el, 'pointerdown', () => bounce?.cancel());
  function replay() {
    if (o.disabled) return;
    bounce?.cancel();
    bounce = animate(el, [{ scale: '.967' }, { scale: '1.018', offset: 0.46 }, { scale: '1' }], 410, {
      easing: 'ease-out',
    });
  }
  listen(el, 'click', () => {
    replay();
    send(o.label, 'action');
  });
  return {
    replay,
    refresh() {
      if (box.hasAttribute('data-still')) reset();
    },
  };
}

function renderToast({ box, $, o, text, send, icon, listen, animate, signal }) {
  box.innerHTML =
    '<div class="glass notice"><div class="mark">' +
    icon('<path d="m5 12 5 5 9-10"/>') +
    '</div><span role="status"></span><button type="button" class="close press" aria-label="Dismiss">' +
    icon('<path d="M6 6l12 12M6 18 18 6"/>') +
    '</button></div><button type="button" class="glass again press" hidden>Show toast</button>';
  const panel = $('.notice'),
    again = $('.again');
  let timer;
  function dismiss() {
    clearTimeout(timer);
    panel.hidden = true;
    again.hidden = o.hideTrigger === true;
    send('dismiss', 'action');
  }
  function show() {
    clearTimeout(timer);
    panel.hidden = false;
    again.hidden = true;
    text('span', o.message);
    animate(panel, [
      { transform: 'translateY(22px) scale(.88)', opacity: 0 },
      { transform: 'translateY(-5px) scale(1.03)', opacity: 1, offset: 0.66 },
      { transform: 'none' },
    ]);
    if (+o.timeout > 0) timer = setTimeout(dismiss, +o.timeout);
  }
  listen($('.close'), 'click', dismiss);
  listen(again, 'click', show);
  signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
  show();
  return { show, dismiss, replay: show };
}

function renderSlider({ box, $, o, text, listen, icon, send, animate }) {
  box.innerHTML =
    '<label class="glass control"><span class="line">' +
    icon('<path d="M3 9h4l5-4v14l-5-4H3ZM16 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>') +
    '<span class="clip"></span><output></output></span><span class="track"><input type="range" min="0" max="100"></span></label>';
  const input = $('input');
  text('.clip', o.label);
  input.setAttribute('aria-label', o.label);
  function setValue(v) {
    input.value = v;
    text('output', input.value + '%');
    box.style.setProperty('--amount', input.value + '%');
  }
  listen(input, 'input', () => {
    setValue(input.value);
    send(+input.value);
  });
  setValue(o.value);
  return { setValue, replay: () => animate($('.control'), [{ scale: '.92' }, { scale: 1 }]) };
}

function renderSearch({ box, $, o, listen, send, icon, animate }) {
  box.innerHTML =
    '<form class="glass" role="search">' +
    icon('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>') +
    '<input type="search" dir="auto"><button type="button" aria-label="Clear search">' +
    icon('<path d="M6 6l12 12M6 18 18 6"/>') +
    '</button></form>';
  const input = $('input');
  input.placeholder = o.placeholder;
  input.setAttribute('aria-label', o.placeholder || 'Search');
  function setValue(s) {
    input.value = s;
    $('button').hidden = !s;
  }
  function clear() {
    setValue('');
    input.focus();
    send('');
  }
  listen(input, 'input', () => {
    $('button').hidden = !input.value;
    send(input.value);
  });
  listen(input, 'keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      clear();
    }
  });
  listen($('button'), 'click', clear);
  listen($('form'), 'submit', (e) => {
    e.preventDefault();
    send(input.value, 'action');
  });
  setValue(o.value);
  return { setValue, replay: () => animate($('form'), [{ scale: '.89' }, { scale: 1 }]) };
}

function renderSelect({ box, $, o, listen, send, icon, animate }) {
  box.innerHTML =
    '<div class="glass wrap"><select aria-label="Choose an option"></select>' +
    icon('<path d="m7 9 5-5 5 5M7 15l5 5 5-5"/>') +
    '</div>';
  const select = $('select');
  for (const label of String(o.items).split(/[,،]/)) select.add(new Option(label.trim()));
  function setValue(v) {
    select.selectedIndex = Math.max(0, Math.min(+v || 0, select.length - 1));
  }
  setValue(o.value);
  listen(select, 'change', () => send(select.selectedIndex));
  return {
    setValue,
    replay: () =>
      animate($('svg'), [{ translate: '0 -.15em' }, { translate: '0 .15em' }, { translate: '0' }]),
  };
}

function renderCheck({ box, $, o, text, send, listen, animate }) {
  box.innerHTML = '<label class="glass"><input type="checkbox"><span class="clip"></span></label>';
  text('span', o.label);
  const input = $('input');
  function setValue(v) {
    input.checked = !!v;
  }
  setValue(o.value);
  listen(input, 'change', () => {
    animate(input, [{ scale: 0.7 }, { scale: 1.15 }, { scale: 1 }]);
    send(input.checked);
  });
  return { setValue, replay: () => input.click() };
}

function renderDialog({ box, $, o, text, listen, send, animate }) {
  box.innerHTML =
    '<button class="glass launch press" type="button"></button><dialog aria-labelledby="heading"><h3 id="heading"></h3><p></p><form method="dialog"><button value="cancel">Cancel</button><button class="ok" value="confirm"></button></form></dialog>';
  text('.launch', o.label);
  text('h3', o.heading);
  text('p', o.message);
  text('.ok', o.confirm);
  const d = $('dialog');
  d.className = 'glass';
  function show() {
    if (d.open) return;
    d.returnValue = 'cancel';
    d.showModal();
    animate(d, [
      { opacity: 0, scale: 0.89 },
      { opacity: 1, scale: 1 },
    ]);
  }
  listen($('.launch'), 'click', show);
  listen(d, 'close', () => send(d.returnValue, 'action'));
  return {
    show,
    dismiss: () => d.close('cancel'),
    replay: show,
    dispose: () => {
      if (d.open) d.close();
    },
  };
}

function renderAccordion({ box, $, o, text, icon, listen, animate, send }) {
  box.innerHTML =
    '<details class="glass"><summary><span class="clip"></span>' +
    icon('<path d="M12 4v16M4 12h16"/>') +
    '</summary><p></p></details>';
  text('span', o.heading);
  text('p', o.message);
  const d = $('details');
  let now;
  function setValue(v) {
    now = d.open = !!v;
  }
  setValue(o.value);
  listen(d, 'toggle', () => {
    if (now !== d.open) {
      now = d.open;
      if (now)
        animate($('p'), [
          { opacity: 0, translate: '0 -4px' },
          { opacity: 0.88, translate: '0 0' },
        ]);
      send(now);
    }
  });
  return {
    setValue,
    replay: () => {
      d.open = !d.open;
    },
  };
}

function renderCard({ box, $, o, text, icon, animate, listen, send }) {
  box.innerHTML =
    '<article class="glass"><small></small><h3 class="clip"></h3><p></p><button type="button" class="press"><span></span>' +
    icon('<path d="M4 12h15M12 5l7 7-7 7"/>') +
    '</button></article>';
  for (const [selector, key] of [
    ['small', 'eyebrow'],
    ['h3', 'heading'],
    ['p', 'message'],
    ['span', 'label'],
  ])
    text(selector, o[key]);
  function replay() {
    animate($('article'), [
      { transform: 'perspective(700px) rotateX(9deg) translateY(10px)', opacity: 0.35 },
      { transform: 'none', opacity: 1 },
    ]);
  }
  listen($('button'), 'click', () => {
    replay();
    send(o.label, 'action');
  });
  return { replay };
}

function renderOrbit({ box, $, o, animate }) {
  box.innerHTML =
    '<div class="space" aria-hidden="true"><div class="glass orb"></div><div class="axis"><div class="ring"><i class="dot"></i></div></div></div>';
  function replay() {
    for (const [sel, sign] of [
      ['.ring', 1],
      ['.dot', -1],
    ]) {
      const el = $(sel);
      el.getAnimations().forEach((a) => a.cancel());
      animate(el, [{ rotate: '0deg' }, { rotate: sign * 360 + 'deg' }], 4200, {
        iterations: o.loop ? Infinity : 1,
        easing: 'linear',
      });
    }
  }
  replay();
  return { replay };
}

function renderRipple({ box, $, o, animate, listen, send }) {
  box.innerHTML =
    '<button type="button" class="waves" aria-label="Ripple"><i class="glass"></i><i class="glass"></i><i class="glass"></i><b></b></button>';
  function replay() {
    box.querySelectorAll('i').forEach((el, i) => {
      el.getAnimations().forEach((a) => a.cancel());
      animate(
        el,
        [
          { scale: 0.2, opacity: 0 },
          { scale: 0.62, opacity: 1, offset: 0.26 },
          { scale: 1.24, opacity: 0 },
        ],
        2450,
        { iterations: o.loop ? Infinity : 1, delay: (i * 280) / o.speed, easing: 'ease-out' },
      );
    });
  }
  listen($('button'), 'click', () => {
    replay();
    send('ripple', 'action');
  });
  replay();
  return { replay };
}

function renderLoader({ box, $, o, animate }) {
  box.innerHTML = '<div class="glass track" role="status"><i></i><i></i><i></i></div>';
  $('.track').setAttribute('aria-label', o.label);
  function replay() {
    box.querySelectorAll('i').forEach((el, i) => {
      el.getAnimations().forEach((a) => a.cancel());
      animate(
        el,
        [
          { scale: 0.76 },
          { scale: 1.12, translate: '0 -.23em', offset: 0.28 },
          { scale: 0.76, offset: 0.6 },
          { scale: 0.76 },
        ],
        1250,
        { delay: (i * 155) / o.speed, iterations: o.loop ? Infinity : 1, easing: 'ease-in-out' },
      );
    });
  }
  replay();
  return { replay };
}

function renderField({ box, $, o, listen, text, send }) {
  box.innerHTML = '<label class="glass field"><span></span><input dir="auto"></label>';
  const input = $('input');
  text('span', o.label);
  input.placeholder = o.placeholder;
  input.required = !!o.required;
  input.type = o.email ? 'email' : 'text';
  input.name = o.email ? 'email' : 'text';
  listen(input, 'input', () => send(input.value));
  listen(input, 'keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing && input.reportValidity()) send(input.value, 'action');
  });
  return { replay: () => input.focus() };
}

function renderHint({ box, $, o, listen, text, animate }) {
  box.innerHTML =
    '<button type="button" class="glass press" aria-describedby="tip"></button><span role="tooltip" class="glass tip" id="tip" hidden></span>';
  const button = text('button', o.label),
    tip = text('.tip', o.message);
  function show() {
    if (!tip.hidden) return;
    tip.hidden = false;
    animate(
      tip,
      [
        { opacity: 0, translate: '0 .4em', scale: 0.89 },
        { opacity: 1, translate: 'none', scale: 1 },
      ],
      310,
    );
  }
  function dismiss() {
    tip.hidden = true;
  }
  listen(button, 'focus', show);
  listen(box, 'pointerenter', show);
  listen(box, 'pointerleave', () => {
    if (button.getRootNode().activeElement !== button) dismiss();
  });
  listen(button, 'blur', dismiss);
  listen(button, 'click', show);
  listen(button, 'keydown', (e) => {
    if (e.key === 'Escape') dismiss();
  });
  return { show, dismiss, replay: () => (tip.hidden ? show() : dismiss()) };
}

function renderProgress({ box, $, o, text, animate }) {
  box.innerHTML =
    '<div class="glass progress" role="progressbar" aria-valuemin="0" aria-valuemax="100"><div><span class="clip"></span><b></b></div><div class="bar"><i></i></div></div>';
  const panel = $('.progress'),
    fill = $('i');
  text('span', o.label);
  panel.setAttribute('aria-label', o.label);
  function setValue(input) {
    const v = Math.min(100, Math.max(0, +input || 0));
    panel.setAttribute('aria-valuenow', String(v));
    text('b', v + '%');
    fill.style.width = v + '%';
  }
  function replay() {
    animate(fill, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 1150);
  }
  setValue(o.value);
  replay();
  return { setValue, replay };
}

function renderPages({ box, $, o, icon, listen, send }) {
  box.innerHTML = '<nav aria-label="Pagination" class="glass"></nav>';
  const nav = $('nav');
  const count = Math.max(2, Math.min(20, Math.round(+o.pages) || 2));
  let current;
  function button(label, content, action) {
    const el = document.createElement('button');
    el.type = 'button';
    el.setAttribute('aria-label', label);
    if (typeof content === 'number') el.textContent = String(content);
    else el.innerHTML = icon(content);
    listen(el, 'click', action);
    nav.append(el);
    return el;
  }
  const previous = button('Previous page', '<path d="m15 6-6 6 6 6"/>', () => choose(current - 1));
  const pages = Array.from({ length: count }, (_, i) =>
    button('Page ' + (i + 1), i + 1, () => choose(i + 1)),
  );
  const next = button('Next page', '<path d="m9 6 6 6-6 6"/>', () => choose(current + 1));
  function setValue(v) {
    current = Math.max(1, Math.min(count, Math.round(+v) || 1));
    const first = Math.max(0, Math.min(count - 5, current - 3));
    pages.forEach((page, i) => {
      page.hidden = i < first || i >= first + 5;
      if (i === current - 1) page.setAttribute('aria-current', 'page');
      else page.removeAttribute('aria-current');
    });
    previous.disabled = current === 1;
    next.disabled = current === count;
  }
  function choose(v) {
    setValue(v);
    send(current);
  }
  setValue(o.value);
  return { setValue, replay: () => choose(current === count ? 1 : current + 1) };
}

export const glassCatalog = [
  {
    ...{
      id: 'toggle',
      name: 'Glass Toggle',
      group: 'Components',
      scene: 'night',
      help: 'Tap the switch or press Space to move the light between two modes.',
      shader: switchOptics,
      spring,
      defaults: {
        gpu: true,
        damping: 55,
        offLabel: 'Sleep',
        onLabel: 'Work',
        value: false,
        blur: 5,
        opacity: 8,
        highlights: 82,
      },
    },
    css: `
.mode{--radius:5em;width:11.5em;height:4.1em;overflow:visible;color:#fff;
 background:radial-gradient(ellipse at 69% 48%,#a500ff 0%,#590bb8 32%,#202069e0 74%,#0f1648af);
 box-shadow:0 .88em 1.35em -.56em rgb(29 57 249 / calc(.57 - var(--day)*.5)),0 -.62em 1.28em -.5em rgb(155 8 255 / calc(.32 - var(--day)*.3)),inset 0 0 .34em #bb90ffb0}
.mode:before{opacity:.29}
.day{position:absolute;inset:0;z-index:-1;border-radius:inherit;opacity:var(--day);
 background:radial-gradient(ellipse at 29% 50%,#ffbf00 12%,#ffba03 31%,#c6b897 72%,#b0b0a8 92%);
 box-shadow:inset 0 0 .42em #fffecd,0 2.6em 1.34em -.65em #171a303d,0 .89em 1em -.36em #ffe38bb0,0 -.58em .96em -.39em #fff2a67d}
.knob{position:absolute;width:5.5em;height:5.5em;left:6.58em;top:-.7em;display:grid;place-items:center;
 border-radius:50%;background:radial-gradient(ellipse at var(--glint) 0,#fff2,transparent 33%),radial-gradient(closest-side,transparent 57%,#11153214 78%,#e3ecff38);
 -webkit-backdrop-filter:saturate(122%);backdrop-filter:saturate(122%) var(--warp, );
 box-shadow:inset .02em .03em .085em #ffffffac,inset -.06em -.08em .12em #aecfff7a,inset 0 -.28em .55em #accaff42,0 .23em .35em #08091c0f}
.mode.gpu,.mode.gpu .day,.mode.gpu .knob{background:none}
.mode.gpu:before{display:none}
.mode.gpu .knob{backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:0 .18em .4em #0d143010}
.mode.gpu{box-shadow:0 .8em 1.5em -.52em rgb(15 33 212 / calc(.54 - var(--day)*.5)),0 -.64em 1.1em -.41em rgb(126 0 253 / calc(.29 - var(--day)*.29))}
.mode.gpu .day{box-shadow:0 2.85em 1.25em -.64em #171a303d,0 .92em 1em -.36em #ffe38bb0,0 -.58em .96em -.39em #fff2a67d}
.mode canvas{position:absolute;left:-2.25em;top:-1.2em;width:16em;height:6.5em;pointer-events:none}
.knob svg{position:absolute;width:1.72em;height:1.72em;fill:white;stroke:none;filter:drop-shadow(0 0 .24em #ffacfe)}
.caption{font-size:1.58em;font-weight:370;letter-spacing:-.023em;position:absolute;max-width:51%;text-shadow:0 1px .26em #22032a30}
.a{left:.72em}.b{right:.76em}
.a,.knob svg:first-child{opacity:clamp(0,1.19 - var(--day)*1.38,1)}
.b,.knob svg+svg{opacity:clamp(0,var(--day)*1.38 - .19,1)}
.knob svg+svg{filter:drop-shadow(0 0 .28em #fff6ba)}

`,
    render: renderToggle,
  },
  {
    ...{
      id: 'navbar',
      name: 'Glass Navbar',
      group: 'Components',
      scene: 'mist',
      help: 'Select a destination. Use the arrow keys to move between links.',
      spring,
      defaults: { items: 'Inbox, Draft', hrefs: '', value: 0, blur: 14, opacity: 6, highlights: 95 },
    },
    css: `
nav.glass{display:flex;align-items:stretch;padding:.45em;border-radius:10em;width:max-content;max-width:100%;direction:ltr;
  box-shadow:inset 0 .15em .5em #cbebff22,inset 0 -.48em .87em -.22em #f6ffff52,0 .3em .58em -.32em #101d2c88,0 0 .12em #172931cc;
  background:linear-gradient(#0a263023,transparent 48%,#dbf6ff0d),var(--face)}
nav.glass:before{background:
 radial-gradient(ellipse 29% 12% at var(--at) 100%,var(--shine),transparent),
 linear-gradient(to right,#10232b77,transparent 15% 85%,#0819209c),
 linear-gradient(180deg,#a6d6ea80,#577d9430 24%,#06151ad9 59%,#fbffffe6 98%);
 padding:max(1px,calc(var(--edge)*1.25)) max(1px,calc(var(--edge)*.72)) max(1px,calc(var(--edge)*1.38))}
nav.glass:after{content:'';pointer-events:none;position:absolute;inset:auto 12% 0;height:.12em;background:linear-gradient(90deg,transparent,var(--shine) 35% 63%,transparent);filter:blur(.026em)}
nav a{position:relative;min-width:0;flex:1 1 0;text-decoration:none;text-align:center;font-weight:400;font-size:1.32em;letter-spacing:-.032em;
 color:inherit;opacity:.49;padding:.94em .46em;transition:opacity var(--quick);border-radius:9em}
nav a[aria-current]{opacity:1}nav a:hover{opacity:.91}nav a[aria-current]:hover{opacity:1}
.indicator{position:absolute;display:block;border-radius:8em;top:.46em;bottom:.46em;left:.46em;background:linear-gradient(#07192163,#10263220);box-shadow:inset 0 .03em .08em #0c17204a,0 .03em .03em #fff1;backdrop-filter:saturate(117%) var(--warp, );pointer-events:none}
.light .indicator{background:#ffffff80}
`,
    render: renderNav,
  },
  {
    ...{
      id: 'button',
      name: 'Glass Button',
      group: 'Components',
      scene: 'pearl',
      help: 'Move across the surface to catch the highlight. Press to send an action.',
      defaults: {
        label: 'Button',
        light: true,
        opacity: 9,
        blur: 6,
        thickness: 145,
        highlights: 100,
        disabled: false,
      },
    },
    css: `
button.glass{--radius:1.48em;min-height:4.24em;width:11.5em;max-width:100%;position:relative;letter-spacing:-.025em;
   box-shadow:0 .46em .7em -.36em var(--shadow),0 .11em .15em #454e6526,
   inset 0 .11em .06em #fff,inset 0 -.11em .08em #fff9,inset .14em .28em .34em -.28em #fff,
   inset 0 0 .22em .12em #6a7a9455,inset 0 -.7em .8em -.35em #ffffffa1,inset .57em -.03em .8em -.43em #52648588,
   inset -.29em .1em .33em -.22em #fff;
   background:radial-gradient(ellipse 46% 43% at var(--mx) var(--my),rgb(255 255 255 / calc(var(--gleam)*.62)),transparent),
    radial-gradient(ellipse 54% 44% at 57% 102%,var(--shine),transparent),
    radial-gradient(ellipse at 18% 66%,#46536e29,transparent 59%),linear-gradient(118deg,#c0cbe02e,#ffffff44 76%,#bcc9dd40),var(--face)}
button.glass.press{transform:perspective(28em) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform var(--quick),filter var(--quick);filter:none}
button.glass.press:active:not(:disabled){transform:translateY(.085em) scale(.97);filter:brightness(1.04)}
.kit:before{content:'';position:absolute;inset:71% 1% -38%;pointer-events:none;
 background:radial-gradient(ellipse 32% 52% at 21% 51%,#26385866,transparent),radial-gradient(ellipse 33% 56% at 81% 51%,#26385875,transparent),
 radial-gradient(ellipse 35% 38% at 50% 56%,#fff,transparent);
 filter:blur(.32em);transition:transform var(--quick),filter var(--quick)}
.kit:has(button:active):before{transform:translateY(-.43em) scale(.94);filter:blur(.2em)}
button.glass b:after{content:'';position:absolute;inset:0;background:radial-gradient(ellipse 5% 9% at 15% 95%,var(--shine) 28%,transparent),radial-gradient(ellipse 5% 8% at 93% 13%,var(--shine) 28%,transparent);z-index:3;filter:drop-shadow(0 0 .14em var(--shine))}
button.glass:before{inset:.035em;background:linear-gradient(96deg,#fff,#5a698060 8%,#fff 18%,#34435799 50%,#fff 77%,#4f5d71c4 87%,#fff 100%)}
button.glass:after{content:"";position:absolute;inset:.19em;border-radius:1.29em;box-shadow:0 0 .1em var(--shine),inset 0 0 .22em #384a6b80,inset 0 -.07em .08em var(--shine);border:1px solid #fff9}
.light button{color:#565d69}
button span{font-size:1.28em;font-weight:425;max-width:82%}
b{position:absolute;inset:-.04em;border-radius:inherit;pointer-events:none;
 background:radial-gradient(ellipse 9% 12% at var(--mx) 97%,var(--shine),transparent),radial-gradient(ellipse 7% 14% at 14% 95%,var(--shine) 18%,transparent),radial-gradient(ellipse 8% 13% at 93% 13%,var(--shine) 18%,transparent),radial-gradient(ellipse 16% 9% at 18% 3%,white,transparent)}
`,
    render: renderButton,
  },
  {
    ...{
      id: 'toast',
      name: 'Glass Toast',
      group: 'Components',
      scene: 'orchid',
      help: 'Dismiss the notification or play it again. Set timeout to zero to keep it open.',
      defaults: { message: 'Changes saved', timeout: 0, opacity: 16 },
    },
    css: `
.notice{display:flex;align-items:center;gap:.65em;width:16.5em;max-width:100%;min-height:3.7em;padding:.65em .65em .65em .84em;--radius:1.25em}
.notice .mark{flex:none;display:grid;place-items:center;width:1.7em;height:1.7em;background:#d6ffeab5;border-radius:50%;color:#085534}
.notice span{font-size:.92em;letter-spacing:-.02em;overflow-wrap:anywhere}
.close{margin-left:auto;width:1.72em;height:1.72em;flex-shrink:0;border-radius:100%;background:#ffffff27}
.close svg{width:1em}.again{padding:.88em 1.23em;--radius:5em}
`,
    render: renderToast,
  },
  {
    ...{
      id: 'slider',
      name: 'Glass Slider',
      group: 'Components',
      scene: 'sky',
      help: 'Drag the thumb or use arrow keys to set a value from 0 to 100.',
      defaults: { label: 'Volume', value: 64, opacity: 16 },
    },
    css: `
.control{width:16em;max-width:100%;padding:1.18em 1.28em 1.05em;--radius:1.5em}
.line{display:flex;align-items:center;gap:.42em;font-size:.91em;font-weight:500}
output{font-variant-numeric:tabular-nums;margin-left:auto}
.track{height:1.32em;margin-top:.68em;display:grid;align-items:center;position:relative}
.track:before{content:"";height:.54em;border-radius:1em;background:linear-gradient(90deg,currentColor var(--amount),#1018252b var(--amount));box-shadow:inset 0 .07em .15em #0002}
input{position:absolute;inset:0;cursor:ew-resize;margin:0;appearance:none;width:100%;height:100%;background:none}
input::-webkit-slider-thumb{appearance:none;height:1.32em;width:1.32em;border-radius:50%;background:linear-gradient(130deg,#fff,#d6eaf8ab);border:1px solid #fff;box-shadow:0 .12em .38em #07172755,inset 0 .13em .15em #fff}
input::-moz-range-thumb{background:white;border:1px solid white;box-shadow:0 .1em .3em #1115;border-radius:50%;height:1.2em;width:1.2em}
`,
    render: renderSlider,
  },
  {
    ...{
      id: 'search',
      name: 'Glass Search',
      group: 'Components',
      scene: 'sea',
      help: 'Type to filter your content. Submit with Enter or press Escape to clear.',
      defaults: { placeholder: 'Search', value: '', opacity: 20 },
    },
    css: `
form{align-items:center;display:flex;gap:.65em;padding:0 .94em;width:16em;height:3.38em;--radius:6em;max-width:100%}
input{flex:1;min-width:0;outline:0;border:none;background:transparent;font-size:1.06em;letter-spacing:-.03em}
input::placeholder{color:inherit;opacity:.84}input::-webkit-search-cancel-button{appearance:none}
form:focus-within{outline:2px solid #84ceff;outline-offset:.18em}
button{border-radius:100%;background:#ffffff3a;width:1.45em;height:1.45em}button svg{width:1em}
`,
    render: renderSearch,
  },
  {
    ...{
      id: 'select',
      name: 'Glass Select',
      group: 'Components',
      scene: 'mint',
      help: 'Use the native menu to pick one of the comma-separated options.',
      defaults: { items: 'Design, Development, QA, AI', value: 0, light: true, opacity: 24 },
    },
    css: `
.wrap{width:13em;max-width:100%;--radius:1.15em}
select{appearance:none;width:100%;border:none;background:none;padding:1em 2.6em 1em 1.14em;font-weight:510;text-overflow:ellipsis}
option{color:CanvasText;background:Canvas}
svg{position:absolute;right:1.05em;top:calc(50% - .6em);pointer-events:none}
`,
    render: renderSelect,
  },
  {
    ...{
      id: 'checkbox',
      name: 'Glass Checkbox',
      group: 'Components',
      scene: 'sand',
      help: 'Toggle a preference with a click or Space. Changes emit a boolean.',
      defaults: { label: 'Notifications', value: true, light: true, opacity: 25 },
    },
    css: `
label{cursor:pointer;display:flex;align-items:center;gap:.72em;padding:.92em 1.1em;font-weight:500;max-width:100%;--radius:1.12em}
input{appearance:none;margin:0;width:1.48em;height:1.48em;flex:none;border-radius:.46em;border:1px solid #fff9;box-shadow:inset 0 .13em .24em #05245130,0 .1em .06em #fff5;background:#fff3}
input:checked{background:linear-gradient(150deg,#53bdff,#0071e3 65%,#1360ba);box-shadow:inset 0 .1em .19em #fff4,0 .1em .18em #226ccc55}
input:checked:after{content:"";display:block;margin:.29em auto 0;width:.64em;height:.33em;border:solid white;border-width:0 0 .13em .13em;transform:rotate(-45deg)}
`,
    render: renderCheck,
  },
  {
    ...{
      id: 'modal',
      name: 'Glass Dialog',
      group: 'Components',
      scene: 'plum',
      help: 'Open the dialog, confirm or cancel. Escape closes it and returns focus.',
      defaults: {
        label: 'Open dialog',
        heading: 'Save changes?',
        message: 'Update your current workspace.',
        confirm: 'Save',
        opacity: 18,
      },
    },
    css: `
button{border-radius:5em;padding:.8em 1.23em;background:#ffffff31}
.launch{--radius:5em;padding:1em 1.6em;font-weight:500}
dialog{position:fixed!important;color:inherit;border:0;width:min(18em,90vw);padding:1.44em;--radius:1.55em;margin:auto}
dialog::backdrop{background:#080c2a64;backdrop-filter:blur(6px)}
dialog.glass{background-color:#22294796}.light dialog.glass{background-color:#ffffffbf}
h3,p{overflow-wrap:anywhere;margin:0}h3{font-size:1.18em;letter-spacing:-.035em}p{margin:.55em 0 1.6em;opacity:.84;font-size:.88em}
form{display:flex;gap:.64em;justify-content:flex-end;font-size:.82em}
.ok{background:#0071e3;color:white}
`,
    render: renderDialog,
  },
  {
    ...{
      id: 'accordion',
      name: 'Glass Accordion',
      group: 'Components',
      scene: 'coast',
      help: 'Open the disclosure with Enter, Space or a tap.',
      defaults: {
        heading: 'How does it work?',
        message: 'Light bends at the edge while the type stays sharp.',
        value: false,
        opacity: 18,
      },
    },
    css: `
details{width:17em;max-width:100%;--radius:1.14em}
summary{display:flex;align-items:center;justify-content:space-between;list-style:none;cursor:pointer;padding:1.08em;gap:1.2em;font-weight:520;font-size:.95em;letter-spacing:-.018em}
summary::-webkit-details-marker{display:none}svg{transition:transform var(--quick)}
details[open] svg{transform:rotate(45deg)}
p{overflow-wrap:anywhere;font-size:.84em;margin:0;padding:0 1.2em 1.4em;line-height:1.48;opacity:.88}
`,
    render: renderAccordion,
  },
  {
    ...{
      id: 'card',
      name: 'Glass Card',
      group: 'Components',
      scene: 'aurora',
      help: 'Use the action callback to open a destination in your site.',
      defaults: {
        eyebrow: 'COLLECTION 01',
        heading: 'Afterglow',
        message: 'A study in colour and light.',
        label: 'Explore',
        opacity: 12,
      },
    },
    css: `
article{width:16em;max-width:100%;padding:1.35em 1.4em;--radius:1.58em}
small{font-weight:550;font-size:.56em;letter-spacing:.14em;opacity:.85}
h3{font-weight:550;font-size:1.9em;line-height:1.12;margin:.42em 0 .16em;letter-spacing:-.048em}
p{font-size:.79em;margin:0 0 1.44em;opacity:.87;overflow-wrap:anywhere}
button{font-size:.78em;border-radius:5em;padding:.62em 1em;gap:.53em;background:#ffffff42;box-shadow:inset 0 0 .17em #fff9}`,
    render: renderCard,
  },

  {
    id: 'field',
    name: 'Glass Input',
    group: 'Components',
    scene: 'iris',
    help: 'Type a value and press Enter to submit. Typed input stays out of the export.',
    defaults: {
      label: 'Email address',
      placeholder: 'you@example.com',
      email: true,
      required: false,
      opacity: 14,
    },
    css: `
.field{display:grid;gap:.34em;padding:.83em 1.1em .85em;width:16em;max-width:100%;--radius:1.12em}
.field span{font-size:.75em;font-weight:550;letter-spacing:-.01em;text-align:start}
.field input{border:none;background:none;outline:none;padding:0;width:100%;font-size:1em}
.field input::placeholder{color:inherit;opacity:.76}
.field:focus-within{outline:2px solid #7fc3ff;outline-offset:.16em}
.field:has(input:user-invalid){outline-color:#ff7f70}
`,
    render: renderField,
  },
  {
    id: 'tooltip',
    name: 'Glass Tooltip',
    group: 'Components',
    scene: 'cloud',
    help: 'Hover, tap or focus the trigger. Press Escape to dismiss.',
    defaults: { label: 'Details', message: 'More information', light: true, opacity: 26 },
    css: `
button{padding:.94em 1.62em;font-weight:500;--radius:4em}
.tip{position:absolute;bottom:calc(100% + .68em);padding:.72em 1.1em;--radius:.83em;text-align:center;width:max-content;max-width:min(85vw,18em);font-size:.82em;overflow-wrap:anywhere}
.tip:after{content:'';position:absolute;inset:100% 0 auto;height:1em}
`,
    render: renderHint,
  },
  {
    id: 'progress',
    name: 'Glass Progress',
    group: 'Components',
    scene: 'aurora',
    help: 'Set a completion percentage or drive the value from your app.',
    defaults: { label: 'Uploading', value: 72, opacity: 16 },
    css: `
.progress{width:15.4em;max-width:100%;padding:1.14em 1.3em;--radius:1.32em}
.progress>div{display:flex;justify-content:space-between;font-size:.9em;align-items:center}
.progress b{font-variant-numeric:tabular-nums;font-weight:530}
.bar{margin-top:.88em;border-radius:1em;background:#11153036;height:.62em;box-shadow:inset 0 .13em .2em #020c3036}
.bar i{height:100%;border-radius:inherit;transition:width var(--ease);transform-origin:left;background:linear-gradient(90deg,#91e1ff,#fff);box-shadow:0 0 .64em #bfffffa6}
`,
    render: renderProgress,
  },
  {
    id: 'pagination',
    name: 'Glass Pagination',
    group: 'Components',
    scene: 'mint',
    help: 'Choose a page or step through the list. Page numbers start at one.',
    defaults: { pages: 8, value: 2, light: true, opacity: 23 },
    css: `
nav{display:flex;border-radius:5em;padding:.33em;gap:.08em;width:max-content;max-width:100%;direction:ltr}
button{font-size:.94em;font-weight:510;width:2.39em;height:2.39em;border-radius:50%;transition:background var(--quick),box-shadow var(--quick);font-variant-numeric:tabular-nums}
button[aria-current]{background:#fff5;box-shadow:inset 0 .05em .18em #fff8,0 .13em .27em #0b254b26}
button:hover:not(:disabled){background:#fff4}
`,
    render: renderPages,
  },
  ...typeEffects,
  {
    ...{
      id: 'orbit',
      name: 'Glass Orbit',
      group: 'Animations',
      scene: 'azure',
      help: 'A glass satellite traces an inclined orbit around a refractive core.',
      defaults: { loop: true, opacity: 14, blur: 4 },
    },
    css: `
.space{position:relative;overflow:clip;overflow-clip-margin:1em;display:grid;place-items:center;width:15em;height:10em}
.orb.glass{width:7.7em;height:7.7em;border-radius:50%;background:radial-gradient(ellipse at 28% 15%,var(--shine),#ffffff10 25%,transparent 50%),radial-gradient(ellipse at 75% 94%,#a0e8ff8f,transparent 50%),var(--face);
box-shadow:inset 0 -.24em .33em -.21em #fff,inset .46em .84em 1em #d8e7ff5c,inset -.41em -.56em 1.3em #ffffff36,0 .6em 1.5em #17255f54}
.axis{position:absolute;transform:rotate(-23deg) scaleY(.37);width:14em;aspect-ratio:1}
.ring{height:100%;border:.07em solid #ffffffa6;position:relative;display:grid;place-items:center;border-radius:50%;transform:rotate(-12deg)}
.dot{position:absolute;right:-.9em;display:block;width:2em;height:2em}
.dot:before{display:block;content:'';width:100%;height:100%;border-radius:50%;transform:scaleY(2.7);background:radial-gradient(circle at 27% 27%,white 3%,#c5eaff 16%,#a793ff 48%,#6f63ec 65%,#edb4fa 79%,white);box-shadow:0 0 1.6em #caeaffc4}`,
    render: renderOrbit,
  },
  {
    ...{
      id: 'ripple',
      name: 'Liquid Ripple',
      group: 'Animations',
      scene: 'lagoon',
      help: 'Tap or press Space to send out a new set of waves.',
      defaults: { loop: true, blur: 5, opacity: 9 },
    },
    css: `
.waves{width:9.8em;aspect-ratio:1;position:relative;display:grid;place-items:center;border-radius:50%}
.waves i{position:absolute;inset:0;display:block;--radius:50%;border-radius:100%;box-shadow:inset 0 .16em .29em #ffffff70,inset 0 -.2em .2em #05173544,0 .19em .28em #09245733}
.waves i:nth-child(2){inset:13%}.waves i:nth-child(3){inset:25%}
.waves b{display:block;width:2.35em;aspect-ratio:1;border-radius:100%;background:radial-gradient(circle at 37% 26%,white,#b1f4ff96 17%,#17a4cb88 65%,#e9fffd 93%);box-shadow:0 .35em .6em #00294288,inset 0 .13em .19em #fff;z-index:1}`,
    render: renderRipple,
  },
  {
    ...{
      id: 'loader',
      name: 'Glass Loader',
      group: 'Animations',
      scene: 'purple',
      help: 'An indeterminate loading indicator with a screen reader label.',
      defaults: { label: 'Loading', loop: true, opacity: 14 },
    },
    css: `
.track{display:flex;align-items:center;gap:.62em;--radius:8em;padding:.89em 1.4em}
.track i{width:1.48em;height:1.48em;border-radius:50%;background:radial-gradient(circle at 30% 20%,white 3%,#fcf3ff88 19%,#ebaaff21 64%,#e7cafdcc 86%);box-shadow:0 .21em .54em #32167255,inset 0 .08em .12em #fff9}
.track i:nth-child(2){background-color:#ffcaeb99}.track i:last-child{background-color:#9db9ff99}`,
    render: renderLoader,
  },
  ...transitions,
  ...scrollEffects,
];
for (const entry of glassCatalog) {
  if (['Text Animations', 'Transitions', 'Scroll Animations'].includes(entry.group))
    entry.defaults.curve = 'smooth';
}

export function createGlassUI(host, id, options = {}) {
  const item = glassCatalog.find((entry) => entry.id === id);
  if (!item) throw new RangeError('Unknown glass component ' + id);
  return mountControl(host, item, options);
}
