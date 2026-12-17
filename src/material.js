export const defaults = Object.freeze({
  x: 0.5,
  y: 0.5,
  width: 0.56,
  height: 0.32,
  round: 1,
  depth: 0.68,
  thickness: 0.48,
  ior: 1.5,
  reflection: 0.58,
  envMix: 0.8,
  envAngle: 0,
  caustics: 0.55,
  adaptive: 0.58,
  inkContrast: 0,
  response: 0.65,
  wave: 0,
  waveAge: 0,
  waveX: 0.5,
  waveY: 0.5,
  velocityX: 0,
  velocityY: 0,
  frost: 0.18,
  dispersion: 0.29,
  shine: 0.78,
  zoom: 0.09,
  lightX: 0.28,
  lightY: 0.24,
  pullX: 0,
  pullY: 0,
  pulse: 0,
  glowSpread: 0.5,
  // Angles are in radians, other controls are relative to the lens.
  angle: 0,
  skew: 0,
  pinch: 0,
  darken: 0,
  opacity: 1,
  bevel: 0.5,
  convexity: 0,
  spill: 0,
  glint: 0,
  lightMix: 0,
  lightAngle: -2.25,
});
export function material(opts = {}) {
  const m = { ...defaults };
  for (const [k, v] of Object.entries(opts)) {
    if (!Object.hasOwn(defaults, k)) throw new TypeError('Unknown material field ' + k);
    if (!Number.isFinite(v)) throw new TypeError(k + ' must be finite');
    if (k === 'angle' || k === 'lightAngle' || k === 'envAngle') {
      m[k] = v;
      continue;
    }
    const position = k === 'x' || k === 'y' || k === 'waveX' || k === 'waveY';
    if (k === 'ior') {
      m[k] = Math.min(2.4, Math.max(1, v));
      continue;
    }
    const signed = ['pullX', 'pullY', 'pinch', 'skew', 'velocityX', 'velocityY'].includes(k);
    const size = k === 'width' || k === 'height';
    const low = position ? -4 : signed ? -1 : size ? 0.005 : 0;
    const high = size || position ? 6 : 1;
    m[k] = Math.min(high, Math.max(low, v));
  }
  return m;
}
