import { vertex, fragment } from './optics.js';
import { material } from './material.js';
export { material, defaults } from './material.js';
export { spring, sampleFrame } from './motion.js';
export { studioEnvironment } from './environment.js';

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
  const u = Object.fromEntries(
    [
      'resolution',
      'box',
      'optic',
      'surface',
      'touch',
      'shape',
      'finish',
      'light',
      'volume',
      'velocity',
      'lighting',
      'wave',
      'inkContrast',
      'offscreen',
    ].map((key) => [key, uniform(key)]),
  );
  const tex = gl.createTexture();
  gl.useProgram(program);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const dim of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, dim, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.uniform1i(uniform('scene'), 0);
  // Keep a second texture unit for lighting. With no environment, both
  // samplers read unit 0 and the shader uses its scene reflection only.
  const environment = uniform('environment');
  let panorama = null;
  function setEnvironment(source) {
    if (disposed) throw Error('Renderer disposed');
    if (source === null) {
      if (panorama) gl.deleteTexture(panorama);
      panorama = null;
      return;
    }
    const map = panorama || gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    try {
      gl.bindTexture(gl.TEXTURE_2D, map);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
      if (gl.getError() !== gl.NO_ERROR) throw Error('Failed to upload the environment');
      panorama = map;
    } catch (err) {
      gl.deleteTexture(map);
      panorama = null;
      throw err;
    } finally {
      gl.activeTexture(gl.TEXTURE0);
    }
  }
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
    if (panorama) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, panorama);
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(environment, panorama ? 1 : 0);
    gl.viewport(0, 0, w, h);
    gl.uniform2f(u.resolution, w, h);
    let input = tex;
    for (const [index, m] of stack.entries()) {
      const output = index < stack.length - 1 ? buffer(index % 2, w, h) : null;
      if (!output) gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, input);
      gl.uniform4f(u.box, w * m.x, h * m.y, w * m.width, h * m.height);
      gl.uniform4f(u.optic, m.depth, m.frost, m.dispersion, m.zoom);
      gl.uniform4f(u.surface, m.round, m.shine, m.pulse, m.bevel);
      gl.uniform4f(u.touch, m.lightX * w, m.lightY * h, m.pullX, m.pullY);
      gl.uniform4f(u.shape, m.angle, m.skew, m.pinch, m.opacity);
      gl.uniform4f(u.finish, m.darken, m.convexity, m.spill, m.glint);
      gl.uniform3f(u.light, m.lightAngle, m.lightMix, m.glowSpread);
      gl.uniform4f(u.volume, m.thickness, m.ior, m.reflection, m.response);
      gl.uniform2f(u.velocity, m.velocityX, m.velocityY);
      gl.uniform4f(u.lighting, panorama ? m.envMix : 0, m.envAngle, m.caustics, m.adaptive);
      gl.uniform4f(u.wave, m.waveX * w, m.waveY * h, m.waveAge, m.wave * m.response);
      gl.uniform1f(u.inkContrast, m.inkContrast);
      gl.uniform1i(u.offscreen, output ? 1 : 0);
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
    setEnvironment,
    setSource(source) {
      if (disposed) throw Error('Renderer disposed');
      ready = false;
      gl.activeTexture(gl.TEXTURE0);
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
        if (panorama) gl.deleteTexture(panorama);
        gl.deleteProgram(program);
        disposed = true;
      }
    },
  };
}
