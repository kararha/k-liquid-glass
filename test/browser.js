const assert = (flag, label) => {
  if (!flag) throw Error(label);
};
try {
  assert(engine, 'Expected WebGL2');
  const pixels = () => canvas.toDataURL();
  const one = pixels();
  shape(0);
  Object.assign(now, target);
  draw();
  assert(one !== pixels(), 'form');
  shape(1);
  Object.assign(now, target);
  draw();
  assert(one === pixels(), 'return');
  stage.dispatchEvent(new PointerEvent('pointermove', { clientX: 45, clientY: 55 }));
  Object.assign(now, target);
  draw();
  assert(one !== pixels(), 'pointer');
  select(1);
  const seek = (k) => {
    $('frame').value = k;
    $('frame').dispatchEvent(new Event('input'));
    return pixels();
  };
  const a = seek(108);
  assert(a !== seek(232), 'motion');
  assert(a === seek(108), 'deterministic');
  refresh(1);
  assert(a !== seek(108), 'backdrop');
  refresh(0);
  assert(a === seek(108), 'reupload');
  assert(document.body.scrollWidth <= innerWidth + 1, 'width');
  document.title = 'PASS web and motion, repeatable pixels';
} catch (e) {
  document.title = 'FAIL ' + String(e);
}
