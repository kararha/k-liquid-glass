import { vertex, fragment } from './optics.js';
import { material } from './material.js';
export { material, defaults } from './material.js';
export { spring, sampleFrame } from './motion.js';

export function createGlass(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) throw Error('WebGL2 unavailable');
  const program = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const stage = gl.createShader(type);
    gl.shaderSource(stage, src);
    gl.compileShader(stage);
    if (!gl.getShaderParameter(stage, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(stage));
    gl.attachShader(program, stage);
    gl.deleteShader(stage);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  const uniform = (name) => gl.getUniformLocation(program, name);
  const u = ['resolution', 'box', 'optic', 'surface', 'touch', 'shape', 'finish', 'light', 'offscreen'].map(
    uniform,
  );
  const tex = gl.createTexture();
  gl.useProgram(program);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const dim of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, dim, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.uniform1i(uniform('scene'), 0);
  let ready = false,
    disposed = false;
  // Reuse two colour buffers. The source stays untouched so a seek always
  // starts with exactly the same pixels.
  const buffers = [];
  function buffer(i, w, h) {
    let b = buffers[i];
    if (!b) {
      b = buffers[i] = { frame: gl.createFramebuffer(), color: gl.createTexture() };
      gl.bindTexture(gl.TEXTURE_2D, b.color);
      for (const dim of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D, dim, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, b.frame);
    if (w !== b.w || h !== b.h) {
      gl.bindTexture(gl.TEXTURE_2D, b.color);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, b.color, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
        throw Error('Glass buffer incomplete');
      b.w = w;
      b.h = h;
    }
    return b;
  }
  function drawLayers(layers) {
    if (!ready || disposed) throw Error('Set a backdrop on a live renderer before drawing');
    if (!Array.isArray(layers) || !layers.length) throw Error('Supply at least one glass layer');
    const w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight;
    const stack = layers.map(material);
    gl.useProgram(program);
    gl.viewport(0, 0, w, h);
    gl.uniform2f(u[0], w, h);
    let input = tex;
    for (const [index, m] of stack.entries()) {
      const output = index < stack.length - 1 ? buffer(index % 2, w, h) : null;
      if (!output) gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, input);
      gl.uniform4f(u[1], w * m.x, h * m.y, w * m.width, h * m.height);
      gl.uniform4f(u[2], m.depth, m.frost, m.dispersion, m.zoom);
      gl.uniform4f(u[3], m.round, m.shine, m.pulse, m.bevel);
      gl.uniform4f(u[4], m.lightX * w, m.lightY * h, m.pullX, m.pullY);
      gl.uniform4f(u[5], m.angle, m.skew, m.pinch, m.opacity);
      gl.uniform4f(u[6], m.darken, m.convexity, m.spill, m.glint);
      gl.uniform4f(u[7], m.lightAngle, m.lightMix, m.glowSpread, 0);
      gl.uniform1i(u[8], output ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (output) {
        input = output.color;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.bindTexture(gl.TEXTURE_2D, input);
        gl.generateMipmap(gl.TEXTURE_2D);
      }
    }
  }
  return {
    setSource(source) {
      if (disposed) throw Error('Renderer disposed');
      ready = false;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
      if (gl.getError() !== gl.NO_ERROR) throw Error('Failed to upload the backdrop');
      ready = true;
    },
    drawLayers,
    draw(options = {}) {
      drawLayers([options]);
    },
    dispose() {
      if (!disposed) {
        for (const b of buffers) {
          gl.deleteFramebuffer(b.frame);
          gl.deleteTexture(b.color);
        }
        gl.deleteTexture(tex);
        gl.deleteProgram(program);
        disposed = true;
      }
    },
  };
}
