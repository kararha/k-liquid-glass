import { createGlass, spring, sampleFrame, studioEnvironment } from './index.js';
import { recorderPose, recorderGeometry, recorderInk, capsule } from './recorder.js';
import { paint } from './scene.js';
import { makeSet } from './velvet.js';
import { iris } from './iris.js';

export const presets = [
  {
    depth: 0.91,
    frost: 0.27,
    dispersion: 0.55,
    bevel: 0.7,
    shine: 0.86,
    darken: 0,
    glowSpread: 0.83,
    thickness: 0.78,
    reflection: 0.76,
    response: 0.78,
    ior: 1.5,
    caustics: 0.8,
    adaptive: 0.74,
  },
  {
    depth: 0.67,
    frost: 0.81,
    dispersion: 0.21,
    bevel: 0.49,
    shine: 0.77,
    darken: 0.02,
    glowSpread: 0.75,
    thickness: 0.5,
    reflection: 0.46,
    response: 0.52,
    ior: 1.42,
    caustics: 0.36,
    adaptive: 0.66,
  },
  {
    depth: 0.89,
    frost: 0.28,
    dispersion: 0.42,
    bevel: 0.83,
    shine: 0.96,
    darken: 0.6,
    glowSpread: 0.91,
    thickness: 0.64,
    reflection: 0.88,
    response: 0.66,
    ior: 1.58,
    caustics: 0.72,
    adaptive: 0.84,
  },
];

export const flags = ['base', 'inner', 'glyph', 'glow', 'rig', 'ripples'];
export const backdrops = ['iris', 'velvet', 'dusk', 'grid'];
export const recorderDefaults = {
  ...presets[0],
  ...Object.fromEntries(flags.map((k) => [k, true])),
  backdrop: 'iris',
  autoPlay: true,
  loop: true,
  speed: 1,
  startFrame: 90,
};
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

// A queued requestAnimationFrame callback can be timestamped before play().
// Clamp elapsed time before adding the selected frame, including on speed changes.
export function recorderFrame(start, elapsedMs, speed, loop) {
  const step = start + Math.floor(Math.max(0, elapsedMs) * 0.06 * speed);
  return loop ? step % 240 : Math.min(239, step);
}

function frameIndex(n) {
  if (!Number.isFinite(n)) throw new TypeError('Frame must be a finite number');
  return Math.max(0, Math.min(239, Math.round(n)));
}
export function recorderOptions(options = {}) {
  const settings = { ...recorderDefaults };
  for (const name of Object.keys(settings)) {
    if (options[name] !== undefined) settings[name] = options[name];
    if (typeof settings[name] !== typeof recorderDefaults[name]) throw new TypeError('Invalid ' + name);
  }
  for (const k in presets[0]) {
    const v = settings[k];
    if (!Number.isFinite(v) || (k === 'ior' ? v < 1 || v > 2.4 : v < 0 || v > 1))
      throw new RangeError('Invalid ' + k);
  }
  if (!Number.isFinite(settings.speed) || settings.speed <= 0 || settings.speed > 4)
    throw new RangeError('Speed must be in (0, 4]');
  if (
    !backdrops.includes(settings.backdrop) &&
    !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(settings.backdrop)
  )
    throw new RangeError('Expected a built-in backdrop or a PNG data URL');
  settings.startFrame = frameIndex(settings.startFrame);
  return settings;
}

// A dedicated host keeps styles, keyboard interaction and cleanup local to one instance.
export function createRecorder(host, options = {}) {
  return mountSurface(host, options);
}
export function mountSurface(host, options = {}, onChange = () => {}) {
  let config = recorderOptions(options);
  let disposed = false;
  function child(type, name, w, h) {
    const node = document.createElement(type);
    node.dataset.glass = name;
    if (w) {
      node.width = w;
      node.height = h;
    }
    hostRoot.append(node);
    return node;
  }
  const hostRoot = document.createElement('div');
  host.append(hostRoot);
  const stage = hostRoot;
  stage.dataset.glass = 'recorder';
  stage.tabIndex = 0;
  stage.setAttribute('role', 'button');
  stage.style.cssText =
    'isolation:isolate;position:relative;display:block;overflow:hidden;width:100%;aspect-ratio:3/2;touch-action:pan-y;cursor:grab;user-select:none;border-radius:inherit;background:#7189d9';
  const photo = child('canvas', 'source', 1080, 810);
  const screenCanvas = child('canvas', 'surface', 1080, 810);
  const fallback = child('div', 'fallback');
  const inkCanvas = child('canvas', 'ink', 1440, 1080);
  // Keep the host's text smoothing from changing the glyphs in the timer layer.
  for (const canvas of [photo, screenCanvas, inkCanvas]) {
    canvas.style.cssText =
      'position:absolute;top:-6.25%;left:0;width:100%;height:112.5%;max-height:none;display:block;pointer-events:none;-webkit-font-smoothing:auto';
    canvas.setAttribute('aria-hidden', 'true');
  }
  fallback.style.cssText =
    'display:none;position:absolute;transform:translate(-50%,-50%);border:1px solid #ffffffa0;background:#0b18404a;box-shadow:inset 0 0 8px #ffffff6a,0 5px 10px #06102050';
  const back = photo.getContext('2d', { willReadFrequently: true }),
    art = inkCanvas.getContext('2d', { willReadFrequently: true }),
    studioMap = studioEnvironment();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let velvet,
    imageVersion = 0;
  let engine,
    kind = 0,
    frame = 90,
    playing = false,
    epoch = 0,
    playOrigin = 0,
    queued = 0,
    previous = 0,
    drag = null,
    release = null,
    live = null,
    output;

  const rest = { open: 1, px: 460, py: 166, dx: 0, dy: 0, angle: -2.38 };
  let target = { ...rest },
    current = { ...rest },
    speed = {},
    timelineSpeed = null;

  function clearMotion() {
    cancelAnimationFrame(queued);
    queued = 0;
    playing = false;
    live = null;
  }
  function timeline(value) {
    release = null;
    const s = sampleFrame(value, 60, motionKeys);
    frame = value;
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
    // Central differences keep the lighting identical on playback and direct seeks.
    const prev = sampleFrame(Math.max(0, frame - 1), 60, motionKeys);
    const next = sampleFrame(frame + 1, 60, motionKeys);
    timelineSpeed = {
      open: (next.open - prev.open) * 30,
      dy: (next.pull - prev.pull) * 30,
      px:
        kind === 1
          ? (720 * 0.19 * 60 * Math.sin(frame / 42)) / 42
          : frame > 104 && frame < 155
            ? (-300 * 60) / 51
            : 0,
    };
    return s;
  }
  function draw() {
    const f = config,
      vals = Object.fromEntries(Object.keys(presets[0]).map((k) => [k, config[k]])),
      s = sampleFrame(frame, 60, motionKeys),
      t = current.open;
    const seconds = live == null ? Math.max(0, (frame - 26) / 60) : live;
    const envelope =
      live == null ? s.level : 0.42 + 0.27 * Math.sin(seconds * 7) + 0.18 * Math.sin(seconds * 13.2);
    const a = recorderPose(t, seconds, f.glow ? envelope : 0);
    a.pull = [current.px, current.py, current.dx, current.dy];
    a.lightAngle = current.angle;
    const v = timelineSpeed ?? speed;
    const contact = kind === 1 ? 1 : Math.hypot(current.dx, current.dy);
    a.velocityX = Math.tanh(((v.px || 0) * contact + (v.open || 0) * 110 + (v.dx || 0) * 55) / 550);
    a.velocityY = Math.tanh(((v.dy || 0) * 65 + (v.py || 0) * contact) / 450);
    a.response = vals.response;
    if (f.ripples && !reduce.matches) {
      if (release) {
        Object.assign(a, release.pose);
      } else if (timelineSpeed && frame > 144 && frame < 204) {
        Object.assign(a, {
          waveX: (542 - 300 * (40 / 51)) / 720,
          waveY: 188 / 540,
          waveAge: (frame - 144) / 60,
          wave: 0.9,
        });
      }
    }
    a.shell = { ...vals, opacity: Number(f.base) };
    a.lens = {
      shine: vals.shine,
      glint: vals.shine,
      reflection: vals.reflection,
      thickness: vals.thickness * 0.67,
      ior: vals.ior,
      caustics: vals.caustics,
      adaptive: vals.adaptive,
    };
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
          inkContrast: 0,
          convexity: 0.24,
          pulse: shell.pulse * 0.27,
        });
      } else
        Object.assign(shell, {
          width: 0.37 + 0.3 * t,
          height: 0.36 + 0.078 * t,
          round: 0.38,
          inkContrast: Number(f.glyph),
          pinch: 0,
          pulse: shell.pulse * 0.43,
        });
    }
    output = { layers, pose: a, kind };
    if (engine) engine.drawLayers(layers);
    else {
      const b = fallback;
      Object.assign(b.style, {
        top: 112.5 * shell.y - 6.25 + '%',
        left: 100 * shell.x + '%',
        width: 100 * shell.width + '%',
        height: 112.5 * shell.height + '%',
        opacity: shell.opacity,
        borderRadius:
          Math.min(stage.clientWidth * shell.width, stage.clientHeight * shell.height) * shell.round * 0.5 +
          'px',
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

    const open = t > 0.5;
    stage.dataset.frame = String(frame);
    stage.dataset.playing = String(playing);
    stage.dataset.renderer = engine ? 'webgl2' : 'css';
    stage.setAttribute(
      'aria-label',
      (open ? 'Collapse' : 'Expand') + [' simulated recorder', ' lens', ' panel'][kind],
    );
    stage.setAttribute('aria-expanded', String(open));
    onChange({ frame, playing, open, kind, webgl: !!engine, live: live != null });
  }
  let moved = false;
  function run(timestamp) {
    queued = 0;
    let pending = false;
    const dt = Math.max(0, Math.min(0.06, (timestamp - previous) / 1000));
    previous = timestamp;
    if (playing) {
      moved = false;
      timeline(recorderFrame(playOrigin, timestamp - epoch, config.speed, config.loop));
      if (!config.loop && frame === 239) clearMotion();
      else pending = true;
    } else {
      timelineSpeed = null;
      if (release) {
        release.pose.waveAge = Math.max(0, (timestamp - release.start) / 1000);
        if (release.pose.waveAge >= 1 || reduce.matches) release = null;
        else pending = true;
      }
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
    if (!disposed && !queued) queued = requestAnimationFrame(run);
  }
  function change() {
    clearMotion();
    target.open = current.open > 0.5 ? 0 : 1;
    if (target.open && kind === 0 && !reduce.matches) {
      epoch = performance.now();
      live = 0;
    }
    refresh();
  }

  function poster() {
    const version = ++imageVersion;
    const name = config.backdrop;
    if (name === 'iris') iris(photo);
    else if (name === 'velvet') {
      velvet ??= makeSet();
      back.drawImage(velvet({ offsetY: -25, lift: -31, sceneScale: 1.035 }), 0, 0);
    } else if (name === 'dusk' || name === 'grid') paint(photo, name === 'dusk' ? 0 : 1);
    else {
      const img = new Image();
      img.onload = () => {
        if (disposed || imageVersion !== version) return;
        back.clearRect(0, 0, photo.width, photo.height);
        back.drawImage(img, 0, 0, photo.width, photo.height);
        engine?.setSource(photo);
        draw();
      };
      img.onerror = () => {
        if (!disposed && imageVersion === version) stage.dataset.imageError = 'true';
      };
      img.src = name;
      return;
    }
    engine?.setSource(photo);
  }
  function useFallback() {
    engine?.dispose();
    engine = null;
    fallback.style.display = 'block';
    screenCanvas.style.display = 'none';
  }
  function startEngine() {
    try {
      engine = createGlass(screenCanvas);
      engine.setSource(photo);
      if (config.rig) engine.setEnvironment(studioMap);
      fallback.style.display = 'none';
      screenCanvas.style.display = 'block';
    } catch (error) {
      useFallback();
    }
    draw();
  }
  function pointer(e) {
    const r = inkCanvas.getBoundingClientRect();
    return [720 * capsule((e.clientX - r.left) / r.width), 540 * capsule((e.clientY - r.top) / r.height)];
  }
  stage.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    release = null;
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
    if (drag?.moved && !reduce.matches && config.ripples) {
      release = {
        start: performance.now(),
        pose: {
          waveX: target.px / 720,
          waveY: target.py / 540,
          waveAge: 0,
          wave: Math.min(1, Math.hypot(target.dx, target.dy) * 1.4),
        },
      };
    }
    drag = null;
    relax();
  };
  stage.onpointercancel = stage.onlostpointercapture = () => {
    drag = null;
    relax();
  };
  stage.onpointerleave = () => {
    if (!drag && !playing) relax();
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
    useFallback();
    draw();
  };
  screenCanvas.onwebglcontextrestored = startEngine;
  function seek(n) {
    const index = frameIndex(n);
    clearMotion();
    moved = false;
    timeline(index);
    draw();
  }
  function resetClock() {
    playOrigin = frame;
    epoch = performance.now();
  }
  function play(from = frame) {
    const start = frameIndex(from);
    clearMotion();
    playing = true;
    moved = false;
    timeline(start);
    resetClock();
    draw();
    refresh();
  }
  function pause() {
    clearMotion();
    draw();
  }
  function update(patch) {
    const old = config;
    config = recorderOptions({ ...old, ...patch });
    if (config.rig !== old.rig) engine?.setEnvironment(config.rig ? studioMap : null);
    if (config.backdrop !== old.backdrop) poster();
    if (config.speed !== old.speed && playing) resetClock();
    if (config.startFrame !== old.startFrame) seek(config.startFrame);
    if (config.autoPlay !== old.autoPlay || config.startFrame !== old.startFrame) {
      if (config.autoPlay && !reduce.matches) play();
      else pause();
    } else draw();
  }
  function motionPreference() {
    if (reduce.matches) pause();
  }
  reduce.addEventListener('change', motionPreference);
  timeline(config.startFrame);
  poster();
  startEngine();
  if (config.autoPlay && !reduce.matches) play();
  return {
    play,
    pause,
    seek,
    update,
    toggle: change,
    get frame() {
      return frame;
    },
    get playing() {
      return playing;
    },
    get output() {
      return output;
    },
    setMode(n) {
      if (![0, 1, 2].includes(n)) throw new RangeError('Invalid surface');
      kind = n;
      seek(config.startFrame);
    },
    dispose() {
      disposed = true;
      clearMotion();
      reduce.removeEventListener('change', motionPreference);
      screenCanvas.onwebglcontextlost = screenCanvas.onwebglcontextrestored = null;
      engine?.dispose();
      stage.remove();
    },
  };
}
