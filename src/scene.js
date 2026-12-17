// Draw a repeatable backdrop. All imagery in this study is procedural.
export function paint(canvas, mode, image) {
  const w = canvas.width,
    h = canvas.height,
    ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(w / 1440, h / 1000);
  if (image) {
    const z = Math.max(1440 / image.width, 1000 / image.height);
    ctx.drawImage(
      image,
      (1440 - z * image.width) / 2,
      (1000 - z * image.height) / 2,
      image.width * z,
      image.height * z,
    );
  } else if (mode === 1) {
    const gradient = ctx.createLinearGradient(0, 0, 1000, 1000);
    gradient.addColorStop(0, '#173d80');
    gradient.addColorStop(1, '#081728');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1440, 1000);
    for (let k = 0; k < 1440; k += 40) {
      ctx.fillStyle = k % 200 ? '#abceff52' : '#d7eeff8c';
      ctx.fillRect(k, 0, 1.5, 1000);
      ctx.fillRect(0, k, 1440, 1.5);
    }
    ctx.strokeStyle = '#e4efe9';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(720, 500, 120 + i * 53, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#bffbd7';
    ctx.fillRect(0, 493, 1440, 14);
    ctx.fillRect(713, 0, 14, 1000);
  } else {
    const colors = ['#183448', '#317894', '#98adb1', '#f3b68c', '#ff8660', '#af4872'];
    const sky = ctx.createLinearGradient(0, 0, 0, 815);
    colors.forEach((c, j) => sky.addColorStop(j / 5, c));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1440, 1000);
    const glow = ctx.createRadialGradient(866, 382, 105, 866, 382, 490);
    glow.addColorStop(0, '#ffe48eab');
    glow.addColorStop(0.5, '#f89e7252');
    glow.addColorStop(1, '#ff9a6000');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1440, 1000);
    ctx.fillStyle = '#fff3cb';
    ctx.beginPath();
    ctx.arc(866, 386, 139, 0, Math.PI * 2);
    ctx.fill();
    for (let layer = 0; layer < 7; layer++) {
      const crest = (x) =>
        450 +
        layer * 62 +
        Math.cos(x * 0.0042 + layer * 1.052) * 67 +
        Math.sin(x * 0.0114 + 0.55 * layer) * 22 +
        Math.sin((x - layer * 21) * 0.022) * 6;
      const top = ['#bc6c65', '#8b5368', '#594467', '#38516b', '#183e57', '#082e40', '#0e2231'][layer];
      const bottom = ['#ffb170', '#ef9479', '#c88175', '#6d697e', '#326e78', '#174e60', '#091824'][layer];
      const g = ctx.createLinearGradient(0, 352 + layer * 70, 0, 634 + layer * 70);
      g.addColorStop(0, top);
      g.addColorStop(1, bottom);
      ctx.beginPath();
      ctx.moveTo(0, 1020);
      for (let x = 0; x <= 1440; x += 2) ctx.lineTo(x, crest(x));
      ctx.lineTo(1440, 1020);
      ctx.fillStyle = g;
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffddbd63';
      ctx.lineWidth = 1.35;
      ctx.stroke();
      for (let s = 1; s < 19; s++) {
        ctx.beginPath();
        for (let x = 0; x <= 1440; x += 4) ctx.lineTo(x, crest(x + s * 0.9) + s * 7);
        ctx.strokeStyle = 'rgba(255,236,215,' + (0.105 - s * 0.005) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    let seed = 61;
    const pixels = ctx.getImageData(0, 0, w, h);
    for (let j = 0; j < pixels.data.length; j += 4) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const noise = (seed / 4294967296 - 0.5) * 10;
      for (let c = 0; c < 3; c++) pixels.data[j + c] += noise;
    }
    ctx.putImageData(pixels, 0, 0);
  }
  ctx.restore();
}
