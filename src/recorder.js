// Drawing primitives for an externally driven, two-layer recorder.
// Units use the caller's viewport. The microphone never opens from this module.
import { createGlass } from './index.js';
export function capsule(x) {
  return Math.min(1, Math.max(0, x));
}
export function recorderGeometry(width, height, p) {
  if (!(width > 0 && height > 0 && p.w > 0 && p.h > 0)) throw new RangeError('Positive dimensions required');
  if (![width, height, p.x, p.y, p.w, p.h].every(Number.isFinite)) throw new TypeError('Invalid dimensions');
  const angle = p.angle || 0,
    sky = p.skew || 0;
  const hw = (p.w - p.h) / 2;
  const project = (u, v = 0) => [
    p.x + Math.cos(angle) * (u + v * sky) - Math.sin(angle) * v,
    p.y + Math.sin(angle) * (u + v * sky) + Math.cos(angle) * v,
  ];
  const stop = p.button || project(hw),
    mic = p.mic || project(-hw),
    clock = p.timer || project(-0.078 * p.h);
  const ax = p.buttonScaleX ?? 1,
    ay = p.buttonScaleY ?? 1;
  const q = p.lightAngle ?? -2.7,
    level = capsule(p.level ?? 0);
  const motion = {
    velocityX: p.velocityX ?? 0,
    velocityY: p.velocityY ?? 0,
    response: p.response ?? 0.78,
    wave: p.wave ?? 0,
    waveX: p.waveX ?? 0.5,
    waveY: p.waveY ?? 0.5,
    waveAge: p.waveAge ?? 0,
  };
  const tension = capsule(Math.hypot(p.pull?.[2] ?? 0, p.pull?.[3] ?? 0));
  const shell = {
    ...motion,
    x: p.x / width,
    y: p.y / height,
    width: p.w / width,
    height: p.h / height,
    round: 1,
    lightX: (p.pull?.[0] ?? p.x) / width,
    lightY: (p.pull?.[1] ?? p.y) / height,
    pullX: p.pull?.[2] || 0,
    pullY: p.pull?.[3] || 0,
    pinch: p.pinch || 0,
    angle,
    skew: sky,
    depth: 0.91,
    convexity: 0.81,
    bevel: 0.7,
    thickness: 0.78,
    reflection: 0.76,
    frost: 0.27,
    shine: 0.86,
    dispersion: 0.55,
    zoom: 0.16,
    lightMix: 1,
    lightAngle: q,
    spill: 1,
    glowSpread: 0.83,
    inkContrast: 1,
    pulse: level,
    ...p.shell,
  };
  const lens = {
    ...motion,
    x: stop[0] / width,
    y: stop[1] / height,
    width: (p.h * 0.654 * ax) / width,
    height: (p.h * 0.654 * ay) / height,
    angle,
    skew: sky * 0.55,
    lightX: stop[0] / width,
    lightY: stop[1] / height,
    lightAngle: q,
    lightMix: 1,
    glint: 0.82,
    depth: 0.54,
    bevel: 0.39,
    convexity: 0.085,
    frost: 0.76,
    dispersion: 0.46,
    shine: 0.84,
    thickness: 0.52,
    reflection: 0.84,
    // Lifting the shell exposes more of its transmitted colour in the button.
    darken: 0.51 + 0.32 * capsule(p.active ?? 1) - 0.42 * tension * capsule(motion.response),
    zoom: 0.28,
    ...p.lens,
  };
  return { layers: [shell, lens], mic, stop, clock, angle, sky };
}
function microphone(ctx, h, level) {
  const s = h / 160;
  ctx.scale(s, s);
  ctx.strokeStyle = '#fff';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = 3.3;
  ctx.beginPath();
  ctx.roundRect(-7.5, -22, 15, 25, 7.5);
  ctx.stroke();
  if (level > 0.001) {
    const h = 22 * capsule(0.22 + level);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#f12331';
    ctx.fillRect(-5.8, 1.4 - h, 11.6, h);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(-14, -4);
  ctx.bezierCurveTo(-14, 14, 14, 14, 14, -4);
  ctx.moveTo(0, 10);
  ctx.lineTo(0, 17);
  ctx.moveTo(-6, 17);
  ctx.lineTo(6, 17);
  ctx.stroke();
}
export function clockText(seconds = 0) {
  if (!Number.isFinite(seconds)) throw new TypeError('Invalid time');
  const s = Math.max(0, Math.floor(seconds));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
export function recorderInk(ctx, geo, p) {
  const place = ([x, y], paint, opacity = 1) => {
    if (opacity <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(geo.angle);
    ctx.transform(1, 0, geo.sky, 1, 0, 0);
    ctx.globalAlpha = capsule(opacity);
    ctx.fillStyle = '#fbfcff';
    ctx.shadowColor = 'rgba(3,9,26,.24)';
    ctx.shadowBlur = p.h * 0.038;
    ctx.shadowOffsetY = 1;
    paint();
    ctx.restore();
  };
  const visible = p.active ?? 1;
  place(geo.mic, () => microphone(ctx, p.h * (p.micScale ?? 1), p.level || 0), p.micAlpha ?? 1);
  const dim = p.h * 0.22 * (p.stopScale ?? 1);
  place(
    geo.stop,
    () => {
      ctx.beginPath();
      ctx.roundRect(-dim / 2, -dim / 2, dim, dim, dim * 0.248);
      ctx.fill();
    },
    p.stopAlpha ?? visible,
  );
  place(
    geo.clock,
    () => {
      const s = clockText(p.seconds),
        h = p.h * 0.335;
      ctx.font = '500 ' + h + 'px -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif';
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'center';
      const metric = ctx.measureText(s);
      ctx.scale((p.h * (p.clockWidth ?? 0.91)) / metric.width, 1);
      ctx.fillText(s, 0, h * 0.352);
    },
    p.clockAlpha ?? visible,
  );
}
// A transparent ink canvas keeps glyphs outside both refraction passes.
export function createRecorderSurface(canvas, ink, width = 720, height = 540) {
  const glass = createGlass(canvas),
    ctx = ink.getContext('2d', { willReadFrequently: true });
  return {
    setSource: glass.setSource,
    setEnvironment: glass.setEnvironment,
    draw(p) {
      const geo = recorderGeometry(width, height, p);
      if (p.nested === false) glass.draw(geo.layers[0]);
      else glass.drawLayers(geo.layers);
      ctx.setTransform(ink.width / width, 0, 0, ink.height / height, 0, 0);
      ctx.clearRect(0, 0, width, height);
      if (p.ink !== false) recorderInk(ctx, geo, p);
      return geo;
    },
    dispose: glass.dispose,
  };
}

// "open" is controlled externally. The small overshoot above one supplies
// elastic settling while the text and icon stay out of the shader.
export function recorderPose(open, seconds = 0, level = 0) {
  if (![open, seconds, level].every(Number.isFinite)) throw new TypeError('Numeric pose values required');
  const t = Math.max(0, Math.min(1.15, open));
  const w = 189 + 353 * t,
    h = 189 - 23 * t;
  const mid = Math.sin(capsule(t) * Math.PI);
  return {
    x: 360,
    y: 273,
    w,
    h,
    seconds,
    level: capsule(level) * capsule(t),
    pinch: 0.153 * mid,
    buttonScaleX: 1 + 0.22 * mid,
    buttonScaleY: 1 - 0.17 * mid,
    stopScale: capsule((t - 0.55) * 2.22),
    active: capsule((t - 0.52) * 2.24),
    clockAlpha: capsule((t - 0.66) * 3.7),
    micScale: 1 - 0.26 * mid,
    lightAngle: -2.37,
  };
}
