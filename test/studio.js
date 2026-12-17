const check = (condition, msg) => {
  if (!condition) throw Error(msg);
};
try {
  check(engine, 'WebGL2 not available');
  const pix = () => screenCanvas.toDataURL();
  const glyphs = () => inkCanvas.toDataURL();
  const ref = pix(),
    ink = glyphs();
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
    const previous = vals[key];
    fields[key](previous > 0.6 ? 0.1 : 0.94);
    draw();
    check(pix() !== ref, 'no change ' + key);
    fields[key](previous);
    draw();
  }
  const stack = output.layers;
  engine.drawLayers([...stack, { width: 0.36, height: 0.16 }]);
  check(pix() !== ref, 'third layer');
  engine.drawLayers(stack);
  check(pix() === ref, 'dirty intermediate');
  choices('choices')[2].click();
  check(pix() !== ref, 'backdrop');
  choices('modes')[1].click();
  check(output.layers.length === 1, 'lens');
  choices('modes')[2].click();
  check(output.layers[0].round < 1, 'panel');
  choices('modes')[0].click();
  elem('reset').click();
  check(pix() === ref, 'reset');
  elem('code').click();
  check(elem('snippet').textContent.includes('recorder.draw'), 'snippet');
  elem('close').click();
  const duplicate = document.createElement('canvas'),
    overlay = document.createElement('canvas');
  duplicate.width = screenCanvas.width;
  duplicate.height = screenCanvas.height;
  overlay.width = inkCanvas.width;
  overlay.height = inkCanvas.height;
  const copied = createRecorderSurface(duplicate, overlay);
  copied.setSource(photo);
  for (const i of [0, 37, 90, 134, 239]) {
    seek(i);
    const code = snapshot();
    const pose = JSON.parse(code.split('const pose = ')[1].split(';')[0]);
    copied.draw(pose);
    check(duplicate.toDataURL() === pix() && overlay.toDataURL() === glyphs(), 'snippet round trip ' + i);
  }
  copied.dispose();
  for (const i of [1, 2]) {
    choices('modes')[i].click();
    const layers = JSON.parse(snapshot().split('surface.drawLayers(')[1].split(');')[0]);
    check(JSON.stringify(layers) === JSON.stringify(output.layers), 'surface export ' + i);
  }
  choices('modes')[0].click();
  elem('reset').click();
  check(document.body.scrollWidth <= innerWidth + 1, 'layout');
  check(screenCanvas.getContext('webgl2').getError() === 0, 'GL error');
  document.title = 'PASS studio, nested layers, snippet round trip and motion';
} catch (e) {
  document.title = 'FAIL ' + String(e);
}
