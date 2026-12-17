export const defaults = Object.freeze({
  x: 0.5,
  y: 0.5,
  width: 0.56,
  height: 0.32,
  round: 1,
  depth: 0.68,
  frost: 0.18,
  dispersion: 0.29,
  shine: 0.78,
  zoom: 0.09,
  lightX: 0.28,
  lightY: 0.24,
  pullX: 0,
  pullY: 0,
  pulse: 0,
});
export function material(opts = {}) {
  const m = { ...defaults };
  for (const [k, v] of Object.entries(opts)) {
    if (!Object.hasOwn(defaults, k)) throw new TypeError('Unknown material field ' + k);
    if (!Number.isFinite(v)) throw new TypeError(k + ' must be finite');
    const low = k.startsWith('pull') ? -1 : k === 'width' || k === 'height' ? 0.005 : 0;
    m[k] = Math.min(1, Math.max(low, v));
  }
  return m;
}
