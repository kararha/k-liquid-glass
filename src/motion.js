// Pure evaluation in seconds. No caches, wall clock, random input or frame history.
export function sampleFrame(frame, fps, keys) {
  if (!Number.isInteger(frame) || frame < 0 || !(fps > 0) || !Number.isFinite(fps))
    throw new RangeError('Provide a non-negative frame and a positive fps');
  if (!Array.isArray(keys) || !keys.length) throw new TypeError('Supply at least one key');
  const fields = Object.keys(keys[0]).filter((k) => k !== 'time');
  keys.forEach((k, i) => {
    if (!Number.isFinite(k.time) || k.time < 0 || (i && k.time <= keys[i - 1].time))
      throw new RangeError('Use increasing time values in seconds');
    if (Object.keys(k).length !== fields.length + 1 || fields.some((f) => !Number.isFinite(k[f])))
      throw new RangeError('Each key must contain the same finite numeric fields');
  });
  const t = frame / fps;
  let j = keys.findIndex((k) => k.time >= t);
  if (j < 0) j = keys.length - 1;
  const a = keys[Math.max(0, j - 1)],
    b = keys[j];
  const v = a === b ? 1 : Math.min(1, Math.max(0, (t - a.time) / (b.time - a.time)));
  const s = v * v * (3 - 2 * v);
  return Object.fromEntries(fields.map((f) => [f, a[f] + s * (b[f] - a[f])]));
}

// Analytic damped step for interactive values.
export function spring(value, speed, target, seconds, frequency = 23, damping = 0.65) {
  if (
    ![value, speed, target, seconds, frequency, damping].every(Number.isFinite) ||
    seconds < 0 ||
    frequency <= 0 ||
    damping <= 0 ||
    damping >= 1
  )
    throw new RangeError('Invalid spring input');
  const a = frequency * damping,
    b = Math.sqrt(frequency * frequency - a * a);
  const x = value - target,
    y = (speed + a * x) / b,
    decay = Math.exp(-a * seconds);
  const pos = x * Math.cos(b * seconds) + y * Math.sin(b * seconds);
  return [target + decay * pos, decay * (b * (y * Math.cos(b * seconds) - x * Math.sin(b * seconds)) - a * pos)];
}
