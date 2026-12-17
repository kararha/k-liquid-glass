// A small equirectangular light rig, generated once by the caller. Pass a
// canvas (including OffscreenCanvas) when there is no browser document.
export function studioEnvironment(canvas = document.createElement('canvas')) {
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  for (const [at, color] of [
    [0, '#cbd9f3'],
    [0.22, '#657890'],
    [0.43, '#202434'],
    [0.51, '#060917'],
    [0.65, '#273454'],
    [0.84, '#77829c'],
    [1, '#b7cbe3'],
  ])
    gradient.addColorStop(at, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 256);
  // Rectangular light cards and dark flags give the rim alternating bands.
  for (const [x, y, width, height, color] of [
    [53, 71, 21, 105, '#e5f2ff'],
    [134, 29, 207, 31, '#fffaf2'],
    [168, 83, 15, 92, '#0a0c16'],
    [362, 75, 36, 117, '#ebf6ff'],
    [410, 71, 8, 125, '#9db7eb'],
    [157, 190, 175, 15, '#e6efff'],
    [456, 42, 39, 129, '#0a101d'],
  ]) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }
  return canvas;
}
