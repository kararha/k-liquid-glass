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
  const u = ['resolution', 'box', 'optic', 'surface', 'touch'].map(uniform);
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
    draw(options) {
      if (!ready || disposed) throw Error('Set a backdrop on a live renderer before drawing');
      const m = material(options),
        w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight;
      gl.viewport(0, 0, w, h);
      gl.useProgram(program);
      gl.uniform2f(u[0], w, h);
      gl.uniform4f(u[1], w * m.x, h * m.y, w * m.width, h * m.height);
      gl.uniform4f(u[2], m.depth, m.frost, m.dispersion, m.zoom);
      gl.uniform4f(u[3], m.round, m.shine, m.pulse, 0);
      gl.uniform4f(u[4], m.lightX * w, m.lightY * h, m.pullX, m.pullY);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      if (!disposed) {
        gl.deleteTexture(tex);
        gl.deleteProgram(program);
        disposed = true;
      }
    },
  };
}
