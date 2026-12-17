// Draw the known capsule itself so the moving lens can sample its curved lip.
// Keep text and icons in the DOM. No snapshots of the surrounding page.
export function switchOptics(button, signal) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: false });
  if (!gl) return;
  const vertex = `#version 300 es
    out vec2 uv;
    void main(){
      vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      uv = corner;
      gl_Position=vec4(2.*corner-1.,0.,1.);
    }`;
  const fragment = `#version 300 es
    precision highp float;
    in vec2 uv;
    out vec4 color;
    uniform vec4 optics;
    uniform vec4 pose;
    float sq(float x){return x*x;}
    void main(){
      // Distances in em. The switch is 11.5 by 4.1 and the lens diameter is 5.5.
      vec2 p = (uv-.5)*vec2(16.,6.5);
      float day=pose.y;
      vec2 d = (p-vec2(pose.x,0.))/2.75;
      float r=length(d);
      float aa=max(.003,fwidth(r));
      float glass=1.-smoothstep(1.-aa,1.+aa,r);
      float rim=pow(min(r,1.),5.);
      // Concentrate the displacement close to the edge to preserve the core.
      // The lip folds towards the longer part of the track. On the far
      // side the same surface compresses the colour into a narrow caustic.
      float inward=smoothstep(-.06,.38,-d.x*pose.x*.38);
      vec2 deflection=d*(rim*.39-.035)+vec2(.145*pose.x*rim,0.);
      deflection.y-=inward*d.y*(1.2*rim*rim+.08);
      vec2 q=p+deflection*optics.x*glass;
      vec2 arc=vec2(q.x-clamp(q.x,-3.7,3.7),q.y);
      float sd=length(arc)-2.05;
      float lip=exp(-abs(sd)*16./max(.25,optics.y));
      float inside=1.-smoothstep(-aa*2.,aa*2.,sd);
      float lamp=exp(-sq((q.x-pose.x*.74)/4.6)-sq(q.y/(1.12+pose.z*.032)));
      float edge=exp(-abs(sd)*2.9);
      float side=smoothstep(3.5,5.7,abs(q.x));
      float band=exp(-sq((sd+.48)*3.))*glass*side;
      vec3 night=mix(vec3(.094,.105,.30),vec3(.65,.001,1.),pow(lamp,.74));
      night+=vec3(.015,.035,.115)*edge+vec3(.05,.03,.19)*max(0.,-q.y*.44);
      vec3 sun=mix(vec3(.68,.67,.60),vec3(1.,.72,.005),min(1.,lamp*1.37));
      sun+=vec3(.1,.09,.1)*edge+vec3(.085,.085,.03)*max(0.,-q.y*.43);
      night=mix(night,vec3(.07,.05,.33),band*.86);
      night+=vec3(.13,.01,.39)*edge*side;
      sun=mix(sun,vec3(.83,.79,.76),band*.68);
      vec3 track=mix(night,sun,day);
      track+=vec3(.23,.17,.28)*lip*optics.z;
      track=mix(track,vec3(1.),optics.w*.23);
      float spark=exp(-sq((d.x+.4+pose.w*.35)/.52))*smoothstep(.55,.98,d.y);
      float bevel=exp(-abs(1.-r)*48./max(.3,optics.y));
      float light=optics.z*(.095*rim+.36*bevel+.08*spark+.045*max(0.,-d.y))*glass;
      float a=inside+(1.-inside)*glass*(.006+optics.w*.09+light);
      vec3 rgb=mix(vec3(.66,.78,1.),track,inside);
      rgb+=light*vec3(.91,.95,1.)+rim*glass*inside*vec3(.05,.008,.045);
      color=vec4(rgb,a);
    }`;
  const program = gl.createProgram();
  function attach(type, src) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, vertex);
  attach(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  const pose = gl.getUniformLocation(program, 'pose'),
    optics = gl.getUniformLocation(program, 'optics');
  button.prepend(canvas);
  let last;
  function draw(x, day, o, velocity) {
    last = [x, day, o, velocity];
    if (gl.isContextLost()) return;
    gl.useProgram(program);
    gl.uniform4f(pose, x, day, o.blur, velocity / 5);
    gl.uniform4f(optics, o.refraction / 55, o.thickness / 100, o.highlights / 100, o.opacity / 100);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function size() {
    const ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.min(1600, Math.max(1, Math.round(canvas.offsetWidth * ratio)));
    canvas.height = Math.min(650, Math.max(1, Math.round(canvas.offsetHeight * ratio)));
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (last) draw(...last);
  }
  size();
  const observer = new ResizeObserver(size);
  observer.observe(canvas);
  button.classList.add('gpu');
  canvas.addEventListener('webglcontextlost', () => button.classList.remove('gpu'), { signal });
  signal.addEventListener(
    'abort',
    () => {
      observer.disconnect();
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
    { once: true },
  );
  return draw;
}
