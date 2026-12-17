// One cycle across all letters / words. A seek is normalized across this cycle.
// Delays are offsets inside it, so a line stays in phase when it repeats.
function renderType({ box, o, item, animate, signal, progress }) {
  const id = item.id;
  const list = 'items' in o;
  const lines = list
    ? String(o.items)
        .split(/[,،]/)
        .map((x) => x.trim())
        .filter(Boolean)
    : [String(o.label)];
  if (!lines.length) lines.push('');
  const heading = document.createElement('h2');
  heading.dir = 'auto';
  heading.setAttribute('aria-label', lines.join(' · '));
  box.append(heading);
  const span = (t) => {
    const s = document.createElement('span');
    s.textContent = t;
    s.setAttribute('aria-hidden', 'true');
    heading.append(s);
    return s;
  };
  let parts = [],
    overlay;
  if (id === 'reveal') {
    const units = /[\u0600-\u08ff]/.test(lines[0])
      ? lines[0].split(/(\s+)/)
      : typeof Intl.Segmenter === 'function'
        ? [...new Intl.Segmenter().segment(lines[0])].map((x) => x.segment)
        : Array.from(lines[0]);
    for (const t of units) {
      if (!t) continue;
      const s = span(t);
      if (t.trim()) parts.push(s);
    }
  } else if (list) {
    heading.className = id === 'words' ? 'glass word' : 'morph';
    parts = lines.map((word, i) => {
      const el = span(word);
      el.dir = 'auto';
      el.style.opacity = i ? 0 : 1;
      return el;
    });
    if (id === 'morph') {
      const defs = document.createElement('div');
      defs.innerHTML =
        '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="kg-merge" x="-30%" y="-40%" width="160%" height="180%"><feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 9 -3.1"/></filter></svg>';
      box.append(defs);
    }
  } else {
    heading.textContent = lines[0];
    if (id === 'glass-text' && !o.thumbnail && typeof ResizeObserver !== 'undefined') {
      // Clip the filtered backdrop to the glyphs. Use per-line ranges so
      // wrapping and shaping follow the browser's live text layout.
      const layer = document.createElement('div');
      layer.className = 'glyphs';
      layer.setAttribute('data-lens', '');
      layer.setAttribute('aria-hidden', 'true');
      box.prepend(layer);
      const resize = new ResizeObserver(() => {
        const r = heading.getBoundingClientRect(),
          st = getComputedStyle(heading);
        if (!r.width || !r.height || !heading.firstChild) return;
        const c = document.createElement('canvas'),
          scale = Math.min(2, 2048 / r.width, 2048 / r.height);
        c.width = Math.ceil(r.width * scale);
        c.height = Math.ceil(r.height * scale);
        const g = c.getContext('2d');
        g.scale(scale, scale);
        g.font = st.fontWeight + ' ' + st.fontSize + ' ' + st.fontFamily;
        if (st.letterSpacing !== 'normal') g.letterSpacing = st.letterSpacing;
        g.textAlign = 'center';
        g.direction = st.direction;
        const rows = new Map(),
          range = document.createRange();
        let index = 0;
        for (const ch of lines[0]) {
          range.setStart(heading.firstChild, index);
          index += ch.length;
          range.setEnd(heading.firstChild, index);
          const rect = range.getBoundingClientRect();
          if (rect.height) {
            const y = Math.round(rect.bottom - r.top);
            rows.set(y, (rows.get(y) || '') + ch);
          }
        }
        const m = g.measureText(lines[0]);
        for (const [y, line] of rows)
          g.fillText(
            line.trim(),
            r.width / 2,
            y - (m.fontBoundingBoxDescent || parseFloat(st.fontSize) * 0.2),
          );
        layer.style.maskImage = 'url(' + c.toDataURL() + ')';
      });
      resize.observe(heading);
      signal.addEventListener('abort', () => resize.disconnect(), { once: true });
    }
    if (id === 'sweep' || id === 'scan') {
      overlay = document.createElement('i');
      overlay.className = id === 'sweep' ? 'glass sweep' : 'beam';
      if (id === 'sweep') overlay.setAttribute('data-lens', '');
      overlay.setAttribute('aria-hidden', 'true');
      box.append(overlay);
    }
  }
  let tracks = [],
    raf;
  function report() {
    const track = tracks[0];
    if (!track || signal.aborted) return;
    const time = (track.currentTime || 0) / track.effect.getTiming().duration;
    progress(o.loop ? time % 1 : Math.min(1, time));
    if (track.playState === 'running') raf = requestAnimationFrame(report);
  }
  function replay() {
    cancelAnimationFrame(raf);
    tracks.forEach((a) => a.cancel());
    tracks = [];
    const reverse = o.reverse ? -1 : 1;
    const count = list ? lines.length : 1;
    const duration = Math.max(300, Number(o.duration) || 2000) * count;
    const add = (el, frames, easing = 'ease-in-out') => {
      if (o.curve === 'linear') {
        easing = 'linear';
        frames = frames.map(({ easing, ...f }) => f);
      } else if (o.curve === 'expressive') easing = 'cubic-bezier(.45,0,.16,1)';
      const a = animate(el, frames, duration, { iterations: o.loop ? Infinity : 1, fill: 'both', easing });
      if (a) tracks.push(a);
    };
    const clear = box.hasAttribute('data-still');
    if (overlay) overlay.hidden = clear && !o.thumbnail;
    if (clear) {
      if (list) parts.forEach((el, i) => (el.style.opacity = Number(i === (o.reverse ? count - 1 : 0))));
      progress(0);
      return;
    }
    if (id === 'reveal') {
      const delay = Math.min(0.61 / Math.max(1, parts.length - 1), Math.max(0, +o.stagger || 0) / duration);
      const order = o.reverse ? [...parts].reverse() : parts;
      order.forEach((el, i) => {
        const start = i * delay,
          off = {
            opacity: 0,
            filter: 'blur(' + o.blur + 'px)',
            transform: 'translateY(.48em)',
            backgroundPosition: '0% 0',
          };
        const on = {
          opacity: 1,
          filter: 'blur(0)',
          transform: 'translateY(0)',
          backgroundPosition: '100% 0',
        };
        add(
          el,
          [
            { ...off, offset: 0 },
            { ...off, offset: start, easing: 'cubic-bezier(.17,.78,.25,1)' },
            { ...on, offset: start + 0.26 },
            { ...on, offset: 0.89 },
            { ...on, opacity: o.loop ? 0 : 1 },
          ],
          'linear',
        );
      });
    } else if (list) {
      for (let i = 0; i < count; i++) {
        const el = parts[o.reverse ? count - i - 1 : i];
        const last = !o.loop && i === count - 1;
        const morph = id === 'morph';
        const soft = {
          opacity: 0,
          filter: 'blur(' + (morph ? Math.max(2, o.blur) : 6) + 'px)',
          translate: '0 ' + (morph ? 0 : 0.4 * reverse) + 'em',
        };
        const full = { opacity: 1, filter: 'blur(0)', translate: '0 0' };
        const exit = { ...soft, translate: '0 ' + (morph ? 0 : -0.4 * reverse) + 'em' };
        // Offset one copy of a periodic curve per word. Overlap the two
        // blurred alpha fields at the join before thresholding the result.
        if (morph && count > 1) {
          const fade = o.curve === 'expressive' ? 0.17 : o.curve === 'linear' ? 0.36 : 0.29;
          const at = (t) => t / count;
          const sequence = [
            { ...soft, offset: 0 },
            { ...full, offset: at(fade) },
            { ...full, offset: at(1) },
            { ...exit, offset: at(1 + fade) },
            { ...exit, offset: 1 },
          ];
          if (o.loop) {
            const a = animate(el, sequence, duration, {
              delay: (-(count - i) * duration) / count / o.speed,
              iterations: Infinity,
              easing: 'linear',
            });
            if (a) tracks.push(a);
          } else
            add(
              el,
              [
                { ...soft, offset: 0 },
                { ...(i ? soft : full), offset: i / count },
                { ...full, offset: (i + fade) / count },
                { ...full, offset: (i + 1) / count },
                { ...(last ? full : exit), offset: last ? 1 : (i + 1 + fade) / count },
                { ...(last ? full : exit), offset: 1 },
              ],
              'linear',
            );
        } else
          add(
            el,
            [
              { ...soft, offset: 0 },
              { ...soft, offset: i / count, easing: 'ease-out' },
              { ...full, offset: (i + 0.23) / count },
              { ...full, offset: (i + 0.81) / count, easing: 'ease-in' },
              { ...(last ? full : exit), offset: (i + 1) / count },
              { ...(last ? full : exit), offset: 1 },
            ],
            'linear',
          );
      }
    } else if (id === 'scan') {
      const closed = o.reverse ? 'inset(-15% 0 -15% 100%)' : 'inset(-15% 100% -15% 0)';
      add(
        heading,
        [
          { clipPath: closed },
          { clipPath: 'inset(-15% 0 -15% 0)', offset: 0.68 },
          { opacity: 1, offset: 0.88 },
          { opacity: o.loop ? 0 : 1 },
        ],
        'linear',
      );
      add(
        overlay,
        [
          { left: o.reverse ? '100%' : '0%', opacity: 0 },
          { opacity: 1, offset: 0.06 },
          { opacity: 1, offset: 0.61 },
          { left: o.reverse ? '0%' : '100%', opacity: 0, offset: 0.68 },
          { opacity: 0 },
        ],
        'linear',
      );
    } else if (id === 'sweep') {
      add(
        overlay,
        [
          { left: o.reverse ? '118%' : '-18%', opacity: 0 },
          { opacity: 1, offset: 0.17 },
          { opacity: 1, offset: 0.83 },
          { left: o.reverse ? '-18%' : '118%', opacity: 0 },
        ],
        'linear',
      );
    } else {
      const a = o.reverse ? '0% 50%' : '100% 50%',
        b = o.reverse ? '100% 50%' : '0% 50%';
      add(heading, [{ backgroundPosition: a }, { backgroundPosition: b }, { backgroundPosition: a }]);
    }
    if (o.isPreview) report();
  }
  function seek(p) {
    cancelAnimationFrame(raf);
    tracks.forEach((a) => {
      a.pause();
      a.currentTime = p * a.effect.getTiming().duration;
    });
  }
  replay();
  return {
    replay,
    seek,
    dispose() {
      cancelAnimationFrame(raf);
    },
  };
}

const typeStyle = `
  h2{margin:0;max-width:100%;font-size:3.12em;font-weight:630;text-align:center;line-height:1.34;letter-spacing:-.056em;overflow-wrap:anywhere}
  h2:dir(rtl),h2 span:dir(rtl){letter-spacing:normal}
`;
export const typeEffects = [
  {
    ...{
      id: 'reveal',
      name: 'Crystal Reveal',
      group: 'Text Animations',
      scene: 'cloud',
      help: 'Reveal a headline through a moving line of focus. Arabic words stay connected.',
      defaults: {
        label: 'Crystal clear.',
        duration: 3400,
        stagger: 44,
        reverse: false,
        light: true,
        loop: true,
        highlights: 95,
      },
    },
    css: `
h2{font-size:2.33em;letter-spacing:-.064em;font-weight:640;line-height:1.2;margin:0;max-width:100%;text-align:center;overflow-wrap:anywhere}
h2:dir(rtl){letter-spacing:normal}span{display:inline-block;white-space:pre-wrap;overflow-wrap:anywhere;max-width:100%;background:linear-gradient(145deg,currentColor 15%,var(--shine) 40%,currentColor 62%);background-size:300% 140%;background-position:100% 0;background-clip:text;-webkit-text-fill-color:transparent}`,
    render: renderType,
  },
  {
    ...{
      id: 'shimmer',
      name: 'Prism Type',
      group: 'Text Animations',
      scene: 'space',
      help: 'Slide a band of refracted colour through your own text.',
      defaults: { label: 'Prism', duration: 4800, reverse: false, loop: true, highlights: 86 },
    },
    css: `
h2{position:relative;display:block;max-width:100%;text-align:center;font-weight:650;margin:0;letter-spacing:-.066em;font-size:3.27em;line-height:1.23;
 background:linear-gradient(112deg,#dee8ff 8%,#ffffff72 20%,#fff 27%,#99dbff 35%,#bc93ff 42%,#ffe8f4 48%,white 55%,#a7c6ff 62%,#8587dbac 67%,#fff 86%);
 background-position:47% center;background-size:240% 100%;background-clip:text;-webkit-text-fill-color:transparent;-webkit-text-stroke:.014em var(--shine);
 filter:drop-shadow(0 .09em .17em #95a9ff50);overflow-wrap:anywhere}
h2:dir(rtl){letter-spacing:normal}`,
    render: renderType,
  },
  {
    ...{
      id: 'words',
      name: 'Word Shift',
      group: 'Text Animations',
      scene: 'sky',
      help: 'Cycle between short phrases. Use commas to separate them.',
      defaults: { items: 'Design, Build, Create', duration: 1960, reverse: false, loop: true, opacity: 12 },
    },
    css: `
.word{font-size:1.92em;letter-spacing:-.045em;line-height:1;margin:0;min-width:6.1em;max-width:100%;text-align:center;--radius:1.3em;padding:.59em .93em;font-weight:530}
.word{display:grid;place-items:center;line-height:1.32}
.word span{display:block;max-width:100%;grid-area:1/1;overflow-wrap:anywhere}.word span:dir(rtl){letter-spacing:normal}`,
    render: renderType,
  },
  {
    id: 'sweep',
    name: 'Glass Sweep',
    group: 'Text Animations',
    scene: 'aurora',
    help: 'Slide a curved local lens over live type. Adjust refraction to bend the strokes.',
    defaults: {
      label: 'Focus',
      duration: 2700,
      reverse: false,
      loop: true,
      blur: 1,
      opacity: 8,
      refraction: 70,
    },
    css:
      typeStyle +
      `
      .kit{padding:.7em;overflow:clip;overflow-clip-margin:.4em}
      .sweep{position:absolute;top:2%;left:53%;width:30%;height:96%;--radius:6em;transform:translateX(-50%) rotate(14deg);pointer-events:none;
      background:linear-gradient(100deg,#ffffff38,transparent 35%,var(--face) 65%,#ffffff30);box-shadow:inset .16em .07em .26em #fff9,inset -.18em -.05em .26em #1d44a054,.22em .38em .63em #14337d38}
    `,
    render: renderType,
  },
  {
    id: 'morph',
    name: 'Liquid Morph',
    group: 'Text Animations',
    scene: 'plum',
    help: 'Blend the outlines of short phrases. Separate phrases with , or ،.',
    defaults: { items: 'Flow, Form, Feel', blur: 7, loop: true, duration: 1750, reverse: false },
    css:
      typeStyle +
      `
      .morph{display:grid;place-items:center;filter:url(#kg-merge);font-weight:700}
      .morph span{grid-area:1/1;max-width:100%;text-shadow:0 .02em .04em var(--shine)}
    `,
    render: renderType,
  },
  {
    id: 'glass-text',
    name: 'Glass Text',
    group: 'Text Animations',
    scene: 'iris',
    help: 'Move the light across translucent letterforms. Try the effect over a detailed background.',
    defaults: {
      label: 'Glass',
      blur: 2,
      refraction: 64,
      duration: 4100,
      reverse: false,
      loop: true,
      opacity: 16,
      thickness: 115,
      highlights: 95,
    },
    css:
      typeStyle +
      `
    .glyphs{position:absolute;inset:0;mask-size:100% 100%;backdrop-filter:blur(var(--blur)) saturate(165%) var(--warp, );pointer-events:none}
    h2{position:relative;font-weight:800;font-size:3.75em;color:transparent;line-height:1.43;
      background:linear-gradient(113deg,var(--face) 14%,var(--shine) 24%,var(--face) 34%,#08147038 53%,var(--shine) 65%,var(--face) 75%),
       linear-gradient(to bottom,var(--shine) 11%,var(--face) 34%,#12246536 55%,var(--face) 65%,var(--shine) 86%);
      background-size:265% 100%,100% 100%;background-position:53% 50%;background-clip:text;-webkit-background-clip:text;
      -webkit-text-stroke:calc(.021em * var(--rim)) var(--shine);
      filter:drop-shadow(0 .022em .012em #21265980) drop-shadow(.02em .12em .08em #1d247056)}
    `,
    render: renderType,
  },
  {
    id: 'scan',
    name: 'Light Scan',
    group: 'Text Animations',
    scene: 'space',
    help: 'A narrow light reveals the text. Reverse for right-to-left reading.',
    defaults: { label: 'Illuminate', duration: 2600, reverse: false, loop: true },
    css:
      typeStyle +
      `
    h2{font-size:2.66em}
    .beam{position:absolute;left:58%;top:0;bottom:0;width:.086em;background:linear-gradient(transparent,var(--shine) 17% 83%,transparent);
       box-shadow:0 0 .22em #82d4ff,0 0 .72em .07em #499bff,0 0 2em .46em #9045ff6b}
    `,
    render: renderType,
  },
];
