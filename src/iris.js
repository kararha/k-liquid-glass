// Smooth, layered arcs with a narrow luminous rim. The same backdrop is
// generated in Studio and in the exported component, without image requests.
export function iris(canvas) {
  const g = canvas.getContext('2d');
  g.save();
  g.scale(canvas.width / 1080, canvas.height / 810);
  const wash = g.createLinearGradient(80, 0, 880, 810);
  ['#a1e3ff', '#579efe', '#6b6bf8', '#eab8ff', '#ffb39b'].forEach((c, i) => wash.addColorStop(i / 4, c));
  g.fillStyle = wash;
  g.fillRect(0, 0, 1080, 810);
  function arc(cx, cy, rx, ry, rotation, colors) {
    g.save();
    g.translate(cx, cy);
    g.rotate(rotation);
    g.scale(rx, ry);
    const ramp = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [p, c] of colors) ramp.addColorStop(p, c);
    g.fillStyle = ramp;
    g.beginPath();
    g.arc(0, 0, 1, 0, 2 * Math.PI);
    g.fill();
    g.restore();
  }
  arc(4, -190, 910, 562, -0.42, [
    [0, '#250682'],
    [0.45, '#4825de'],
    [0.72, '#4f8cff'],
    [0.91, '#96e5ff'],
    [0.987, '#e2fdff'],
    [1, '#cef5ff00'],
  ]);
  arc(137, 106, -1010, 277, -0.34, [
    [0, '#fff0'],
    [0.67, '#aff7ff00'],
    [0.93, '#ceffff57'],
    [0.985, '#f3ffffa9'],
    [1, '#e7ffff00'],
  ]);
  arc(920, 655, 1360, 553, -0.43, [
    [0, '#613ff3'],
    [0.56, '#6373fc'],
    [0.76, '#9149fe'],
    [0.91, '#f0a3fe'],
    [0.98, '#ffe1f5'],
    [0.996, '#fffbff'],
    [1, '#ffdfff25'],
  ]);
  arc(1067, 640, 1310, 545, -0.5, [
    [0, '#1821b8'],
    [0.54, '#502fe3'],
    [0.82, '#7455f9'],
    [0.94, '#a79fff'],
    [0.993, '#d6e7ff'],
    [1, '#eeffff00'],
  ]);
  arc(1150, 557, 1310, 537, -0.55, [
    [0, '#140764'],
    [0.51, '#251ac5'],
    [0.77, '#413def'],
    [0.91, '#807aff'],
    [0.985, '#abbfff'],
    [1, '#c5efff00'],
  ]);
  arc(1090, 682, 1370, 465, -0.47, [
    [0, '#040d54'],
    [0.56, '#120b86'],
    [0.81, '#1134cf'],
    [0.953, '#4170ff'],
    [0.992, '#70d8ff'],
    [1, '#ddffff80'],
  ]);
  arc(1130, 918, 1220, 534, -0.29, [
    [0, '#2b1390'],
    [0.54, '#02168c'],
    [0.82, '#1251f9'],
    [0.935, '#36a3f9'],
    [0.989, '#93eaff'],
    [1, '#b8eaff00'],
  ]);
  arc(1360, 925, 1210, 497, -0.35, [
    [0, '#5537ff'],
    [0.65, '#404cff'],
    [0.95, '#8ddcff'],
    [0.997, '#d4faff'],
    [1, '#fff0'],
  ]);
  arc(1050, 69, 419, 703, 0.68, [
    [0, '#ff8b92d9'],
    [0.34, '#ff9ed779'],
    [0.73, '#ffabe319'],
    [1, '#ff98b600'],
  ]);
  g.restore();
  // Subtle seeded dithering keeps the long gradients from banding.
  const pixels = g.getImageData(0, 0, canvas.width, canvas.height);
  let seed = 2903;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const noise = (seed / 4294967296 - 0.5) * 4;
    for (let j = 0; j < 3; j++) pixels.data[i + j] += noise;
  }
  g.putImageData(pixels, 0, 0);
}
