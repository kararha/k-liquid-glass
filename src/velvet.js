// Synthetic, seeded lighting test. The scene never samples the reference clip.
export function makeSet() {
  const cache = new Map();
  function orb(pink, idx) {
    let key = (pink ? 'pink' : 'blue') + idx;
    if (cache.has(key)) return cache.get(key);
    let seed = 23321 + 2827 * idx;
    function rand() {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const lattice = Float32Array.from({ length: 512 * 512 }, () => rand() - 0.5);
    function noise(x, y) {
      let i = Math.floor(x),
        j = Math.floor(y),
        a = x - i,
        b = y - j;
      let l = (j & 511) * 512,
        m = ((j + 1) & 511) * 512;
      i = i & 511;
      let k = (i + 1) & 511;
      return (
        (1 - b) * ((1 - a) * lattice[l + i] + a * lattice[l + k]) +
        b * ((1 - a) * lattice[m + i] + a * lattice[m + k])
      );
    }
    let c = document.createElement('canvas'),
      s = 456;
    c.width = c.height = s;
    let ctx = c.getContext('2d');
    let pic = ctx.createImageData(s, s);
    const stops = pink
      ? [
          [30, 3, 31],
          [77, 12, 67],
          [150, 59, 118],
          [208, 129, 165],
          [253, 219, 235],
        ]
      : [
          [2, 11, 32],
          [7, 32, 72],
          [25, 65, 116],
          [75, 115, 171],
          [190, 204, 235],
        ];
    for (let j = 0; j < s; j++)
      for (let i = 0; i < s; i++) {
        let x = ((i + 0.5) * 2) / s - 1,
          y = ((j + 0.5) * 2) / s - 1,
          r = Math.hypot(x, y);
        if (r > 1) continue;
        let z = Math.sqrt(1 - r * r),
          top = -y + 0.17 * x + 0.22 * z;
        let edge = Math.pow(r, 5);
        let value = 0.16 + 0.61 * top + 0.25 * edge - 0.15 * z * z + 0.11 * x;
        value += 0.095 * Math.sin(4 * x - 1.9 * y + idx * 0.74) * z;
        let u = i + 0.43 * noise(i / 6, j / 6),
          v = j + 0.31 * noise(j / 3, i / 3);
        const fuzz =
          noise(u * 0.31, v * 0.31) * 0.37 +
          noise(i * 0.73, j * 0.73) * 0.18 +
          (rand() - 0.5) * 0.16 +
          noise(u * 0.155, v * 0.155) * 0.11;
        value += fuzz * (0.26 + 0.52 * z);
        let v4 = Math.min(3.9999, Math.max(0, value * 4)),
          l = Math.floor(v4);
        let n = (j * s + i) * 4;
        for (let h = 0; h < 3; h++)
          pic.data[n + h] = stops[l][h] + (stops[l + 1][h] - stops[l][h]) * (v4 - l) + fuzz * 41 + 6 * edge;
        pic.data[n + 3] = 255 * Math.min(1, (1 - r) * s * 0.55);
      }
    ctx.putImageData(pic, 0, 0);
    cache.set(key, c);
    return c;
  }
  const set = document.createElement('canvas');
  set.width = 1080;
  set.height = 810;
  const g = set.getContext('2d');
  g.scale(1.5, 1.5);
  // Back rows, a moving central hero, side rows and a front occluder.
  const layout = [
    [-71, 365, 110],
    [121, 335, 115],
    [535, 330, 112],
    [652, 357, 114],
    [32, 360, 118],
    [350, 348, 147, 1],
    [106, 412, 137],
    [589, 408, 137],
    [351, 445, 144],
    [46, 550, 155],
    [613, 541, 150],
    [180, 607, 164],
    [526, 602, 164],
    [35, 680, 164],
    [672, 680, 164],
  ];
  function paint(p) {
    let sky = g.createLinearGradient(0, 0, 350, 430);
    sky.addColorStop(0, p.shot === 4 ? '#385a79' : '#517ea5');
    sky.addColorStop(1, '#7995b2');
    g.fillStyle = sky;
    g.fillRect(0, 0, 720, 540);
    const z = p.sceneScale || 1;
    for (let j = 0; j < layout.length; j++) {
      let [x, y, r, pink] = layout[j];
      let depth = 0.7 + j * 0.038;
      x = 360 + (x - 360) * z + (p.offsetX || 0) * depth;
      y = 310 + (y - 310) * z + (p.offsetY || 0) * depth;
      if (pink) y += p.lift || 0;
      r *= z;
      g.drawImage(orb(!!pink, j % 4), x - r, y - r, 2 * r, 2 * r);
    }
    return set;
  }
  return paint;
}
