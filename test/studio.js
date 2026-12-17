const check = (condition, msg) => {
  if (!condition) throw Error(msg);
};
try {
  navigate('recorder');
  check(webgl, 'WebGL2 not available');
  const stagePart = (key) => elem('stage').querySelector('[data-glass="' + key + '"]');
  const photo = stagePart('source'),
    screenCanvas = stagePart('surface'),
    inkCanvas = stagePart('ink');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const pix = () => screenCanvas.toDataURL();
  const glyphs = () => inkCanvas.toDataURL();
  const initialSource = photo.toDataURL();
  const ref = pix(),
    ink = glyphs();
  elem('play').click();
  check(player.playing && player.frame === 90, 'Playback starts at the selected frame');
  elem('play').click();
  check(!player.playing, 'Playback pauses');
  function seek(n) {
    elem('frame').value = n;
    elem('frame').dispatchEvent(new Event('input'));
    return pix();
  }
  check(ref !== seek(0), 'motion');
  check(ref === seek(90), 'non-deterministic motion');
  elem('inner').click();
  check(pix() !== ref && glyphs() === ink, 'separate inner lens');
  elem('inner').click();
  elem('glyph').click();
  check(pix() === ref && glyphs() !== ink, 'separate ink');
  elem('glyph').click();
  elem('glow').click();
  check(pix() !== ref, 'pulse');
  elem('glow').click();
  for (const key of Object.keys(fields)) {
    const controlRef = seek(key === 'response' ? 134 : 90);
    const slider = document.querySelector('input[aria-label="' + controls[key] + '"]');
    const previous = slider.value;
    slider.value = key === 'ior' ? 112 : +previous > 60 ? 10 : 94;
    slider.dispatchEvent(new Event('input'));
    check(pix() !== controlRef, 'no change ' + key);
    slider.value = previous;
    slider.dispatchEvent(new Event('input'));
    check(pix() === controlRef, 'restore ' + key);
  }
  check(seek(90) === ref, 'material reset');
  const dragged = seek(134);
  seek(215);
  check(seek(134) === dragged, 'kinetic highlight after a backward seek');
  const released = seek(154);
  elem('ripples').click();
  if (!reduce.matches) check(pix() !== released, 'release wave');
  elem('ripples').click();
  seek(230);
  check(seek(154) === released, 'release after a backward seek');
  seek(90);
  elem('rig').click();
  check(pix() !== ref && !snapshot().includes('setEnvironment'), 'remove studio lighting');
  elem('rig').click();
  check(pix() === ref && snapshot().includes('setEnvironment'), 'restore studio lighting');
  const comparison = document.createElement('canvas');
  comparison.width = screenCanvas.width;
  comparison.height = screenCanvas.height;
  const engine = createGlass(comparison),
    studioMap = studioEnvironment();
  engine.setSource(photo);
  engine.setEnvironment(studioMap);
  const stack = player.output.layers;
  const render = (values) => {
    engine.draw({ ...stack[0], ...values });
    return comparison.toDataURL();
  };
  const quiet = render({ response: 0 });
  check(render({ velocityX: -1, velocityY: 1, response: 0 }) === quiet, 'response off');
  check(render({ velocityX: -1 }) !== render({ velocityX: 1 }), 'signed velocity');
  check(render({ ior: 1 }) !== render({ ior: 1.55 }), 'refractive index');
  check(render({ thickness: 0, depth: 0 }) === render({ thickness: 0, depth: 1 }), 'zero path');
  check(render({ wave: 1, waveAge: 0.2, response: 0 }) === quiet, 'response gates ripples');
  const still = render({});
  check(render({ wave: 1, waveAge: 0 }) === still, 'release starts at rest');
  check(render({ wave: 1, waveAge: 1 }) === still, 'release ends at rest');
  check(render({ wave: 1, waveAge: 0.22 }) !== still, 'wave changes the surface');
  check(render({ ior: 1, caustics: 1 }) === render({ ior: 1, caustics: 0 }), 'straight rays do not focus');
  check(render({ envAngle: 1.2 }) !== still, 'rotated lighting');
  const transmittedOnly = render({ reflection: 0 });
  engine.setEnvironment(null);
  check(render({ reflection: 0 }) === transmittedOnly, 'no environment leak when reflection is off');
  const noMap = render({});
  check(render({ envAngle: 1 }) === noMap, 'no map angle without a map');
  engine.setEnvironment(studioMap);
  check(render({ envMix: 0 }) === noMap && render({}) === still, 'restore independent map');
  check(glyphs() === ink, 'optics leaked into ink');
  // A moving canvas must be uploaded for each pose. Rewinding it must restore
  // exactly the same pixels, even after a multi-layer pass.
  const moving = document.createElement('canvas');
  moving.width = photo.width;
  moving.height = photo.height;
  const ctx = moving.getContext('2d');
  for (const color of ['#f9f9f9', '#121421']) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, moving.width, moving.height);
    engine.setSource(moving);
    const lit = render({ adaptive: 1, inkContrast: 1 });
    const clear = render({ adaptive: 1, inkContrast: 0 });
    check((lit !== clear) === (color === '#f9f9f9'), 'contrast follows ambient light');
    check(render({ adaptive: 0, inkContrast: 0 }) !== clear, 'adaptive lighting on ' + color);
    check(
      render({ adaptive: 0, inkContrast: 1 }) === render({ adaptive: 0, inkContrast: 0 }),
      'adaptive off',
    );
  }
  const paintFrame = (x) => {
    ctx.drawImage(photo, 0, 0);
    ctx.fillStyle = '#f8a031';
    ctx.fillRect(x, 0, 35, moving.height);
    engine.setSource(moving);
    engine.drawLayers(stack);
    return comparison.toDataURL();
  };
  const first = paintFrame(410);
  check(first !== paintFrame(600) && first === paintFrame(410), 'moving texture seek');
  engine.setSource(photo);
  engine.drawLayers([...stack, { width: 0.36, height: 0.16 }]);
  check(comparison.toDataURL() !== ref, 'third layer');
  engine.drawLayers(stack);
  check(comparison.toDataURL() === ref, 'dirty intermediate');
  engine.dispose();
  choices('choices')[2].click();
  check(pix() !== ref, 'backdrop');
  selectSurface(1);
  check(player.output.layers.length === 1, 'lens');
  selectSurface(2);
  check(player.output.layers[0].round < 1, 'panel');
  selectSurface(0);
  elem('reset').click();
  check(initialSource === photo.toDataURL(), 'restore background');
  check(pix() === ref, 'reset');
  elem('code').click();
  check(elem('snippet').textContent.includes('recorder.draw'), 'snippet');
  check(
    elem('fullSource') && payload().source.includes('export default GlassRecorder'),
    'portable React component',
  );
  check(payload().prompt.includes(payload().source.trim()), 'prompt contains the runtime');
  elem('preview').click();
  const duplicate = document.createElement('canvas'),
    overlay = document.createElement('canvas');
  duplicate.width = screenCanvas.width;
  duplicate.height = screenCanvas.height;
  overlay.width = inkCanvas.width;
  overlay.height = inkCanvas.height;
  const copied = createRecorderSurface(duplicate, overlay);
  copied.setSource(photo);
  copied.setEnvironment(studioEnvironment());
  for (const i of [0, 37, 90, 134, 154, 239]) {
    seek(i);
    const code = snapshot();
    const pose = JSON.parse(code.split('const pose = ')[1].split(';')[0]);
    copied.draw(pose);
    check(duplicate.toDataURL() === pix(), 'glass round trip ' + i);
    check(overlay.toDataURL() === glyphs(), 'ink round trip ' + i);
  }
  copied.dispose();
  let disposed = false;
  try {
    copied.setEnvironment(studioMap);
  } catch (err) {
    disposed = err.message === 'Renderer disposed';
  }
  check(disposed, 'environment upload after disposal');
  for (const i of [1, 2]) {
    selectSurface(i);
    const layers = JSON.parse(snapshot().split('surface.drawLayers(')[1].split(');')[0]);
    check(JSON.stringify(layers) === JSON.stringify(player.output.layers), 'surface export ' + i);
  }
  selectSurface(0);
  elem('reset').click();
  check(document.body.scrollWidth <= innerWidth + 1, 'layout');
  check(screenCanvas.getContext('webgl2').getError() === 0, 'GL error');
  document.title = 'PASS studio, nested layers, snippet round trip and motion';
} catch (e) {
  document.title = 'FAIL ' + String(e);
}
