// Stage: one picture with a depth map, drawn in WebGL.
// Three things come from the depth map: parallax, materials that roll from front
// to back, and lettering that stands inside the room behind the furniture.
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const VERT = `
attribute vec2 p; varying vec2 v;
void main(){ v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D A, B, S, D, T, G, M;   // picture, next picture, sharp still, depth, text, glow, furniture mask
uniform vec4 cover;                      // image coordinates = v * cover.xy + cover.zw
uniform vec2 move;                       // parallax, in image coordinates
uniform float mixing, wipe, sharp, text, glow;
uniform vec3 ink, lens;                  // lens = centre x, centre y, radius (in heights)
uniform float aspect;

// The depth file holds two maps: true depth on top, evenly spread depth below.
float depth(vec2 u){ return texture2D(D, vec2(u.x, clamp(u.y, .002, .998) * .5)).r; }
float order(vec2 u){ return texture2D(D, vec2(u.x, .5 + clamp(u.y, .004, .996) * .5)).r; }

vec2 look(vec2 u, float plane){
  vec2 o = u;
  for (int i = 0; i < 4; i++) o = u + move * (depth(o) - plane);
  return o;
}

void main(){
  vec2 u = v * cover.xy + cover.zw;
  vec2 o = look(u, .35);

  // Near things change first, far things last.
  float w = mixing;
  if (wipe > .5) {
    float far = 1. - order(o);
    float edge = mixing * 1.18;
    w = 1. - smoothstep(edge - .18, edge, far);
  }
  vec3 c = mix(texture2D(A, o).rgb, texture2D(B, o).rgb, w);
  if (sharp > 0.) c = mix(c, texture2D(S, o).rgb, sharp);

  if (text > 0.) {
    vec2 t = v + move * .15 / cover.xy;
    float light = dot(c, vec3(.3, .6, .1));
    float letter = texture2D(T, t).r * (1. - texture2D(M, o).r) * text;
    c += ink * texture2D(G, t).r * glow * (.25 + light);
    c = mix(c, ink * (.82 + .3 * light + .22 * glow), letter);
  }

  if (lens.z > 0.) {
    float d = distance(vec2(v.x * aspect, v.y), vec2(lens.x * aspect, lens.y));
    float px = 1.5 / 600.;
    float inside = 1. - smoothstep(lens.z - px, lens.z + px, d);
    float n = order(o);
    vec3 map = mix(vec3(.07, .05, .34), vec3(.50, .08, .45), clamp(n / .3, 0., 1.));
    map = mix(map, vec3(.90, .16, .28), clamp((n - .3) / .3, 0., 1.));
    map = mix(map, vec3(1., .92, .78), clamp((n - .6) / .4, 0., 1.));
    c = mix(c, map, inside);
    c = mix(c, vec3(1.), (1. - smoothstep(px, px * 3., abs(d - lens.z))));
  }
  gl_FragColor = vec4(c, 1.);
}`;

const stages = new Set();
let ticking = false;
function tick() {
  let again = false;
  for (const s of stages) if (s.seen && s.step()) again = true;
  ticking = again;
  if (again) requestAnimationFrame(tick);
}
function wake() { if (!ticking) { ticking = true; requestAnimationFrame(tick); } }

function picture(src) {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img);
}

class Stage {
  // focus: which part of the picture to keep when it is cropped (0 to 1, x and y)
  constructor(el, { depth, focus = [.5, .5], strength = .02, zoom = 1.05 }) {
    this.el = el;
    this.canvas = el.querySelector('canvas');
    this.focus = focus; this.strength = strength; this.zoom = zoom; this.depthSrc = depth;
    this.u = { mixing: 0, wipe: 0, sharp: 0, text: 0, glow: 0, ink: [1, 1, 1], lens: [.5, .5, 0] };
    this.aim = [0, 0]; this.at = [0, 0];
    this.dirty = true; this.seen = false; this.ready = false; this.hooks = [];
    stages.add(this);
    this.watch = new IntersectionObserver(([e]) => {
      this.seen = e.isIntersecting;
      if (this.seen) { this.start(); wake(); }
    }, { rootMargin: '30% 0px' });
    this.watch.observe(el);
    this.started = new Promise(done => { this.onStart = done; });
  }

  // Contexts are made only when a stage comes near the screen.
  start() {
    if (this.gl !== undefined) return;
    const gl = this.gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false }) || this.canvas.getContext('webgl', { alpha: false, antialias: false }) || null;
    if (!gl) { this.onStart(false); return; }
    this.build();
    this.sizer = new ResizeObserver(() => this.resize());
    this.sizer.observe(this.el);
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.el.classList.remove('live'); this.lost = true; });
    this.resize();
    picture(this.depthSrc).then(img => { this.set('D', img); this.onStart(true); }, () => this.onStart(false));
  }

  build() {
    const gl = this.gl, prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    this.loc = {};
    for (const n of ['cover', 'move', 'mixing', 'wipe', 'sharp', 'text', 'glow', 'ink', 'lens', 'aspect']) this.loc[n] = gl.getUniformLocation(prog, n);
    this.tex = {};
    ['A', 'B', 'S', 'D', 'T', 'G', 'M'].forEach((n, unit) => {
      const t = gl.createTexture();
      this.tex[n] = { t, unit };
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
      gl.uniform1i(gl.getUniformLocation(prog, n), unit);
    });
  }

  // Put an image, bitmap or canvas into a slot. Same source twice costs nothing.
  set(name, src, smooth = false) {
    const gl = this.gl, slot = this.tex[name];
    if (slot.src === src && src.nodeName !== 'CANVAS') return;
    slot.src = src;
    gl.activeTexture(gl.TEXTURE0 + slot.unit); gl.bindTexture(gl.TEXTURE_2D, slot.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    if (smooth && gl.generateMipmap && 'texStorage2D' in gl) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    if (name === 'A') { this.ratio = (src.naturalWidth || src.width) / (src.naturalHeight || src.height); this.fit(); this.ready = true; }
    this.touch();
  }

  resize() {
    const r = this.el.getBoundingClientRect();
    this.w = r.width; this.h = r.height;
    const scale = Math.min(devicePixelRatio || 1, 2, 2200 / Math.max(r.width, 1));
    this.canvas.width = Math.max(1, Math.round(r.width * scale));
    this.canvas.height = Math.max(1, Math.round(r.height * scale));
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.fit();
    for (const f of this.hooks) f();
    this.draw();
  }

  // Same crop as object-fit: cover, with a little spare picture at the edges.
  fit() {
    const box = this.w / this.h, pic = this.ratio || 16 / 9;
    let sx = Math.min(1, box / pic) / this.zoom, sy = Math.min(1, pic / box) / this.zoom;
    this.cover = [sx, sy, (1 - sx) * this.focus[0], (1 - sy) * this.focus[1]];
  }

  touch() { this.dirty = true; wake(); }

  step() {
    if (!this.gl || this.lost) return false;
    let busy = false;
    for (const k of [0, 1]) {
      const gap = this.aim[k] - this.at[k];
      if (Math.abs(gap) > .001) { this.at[k] += gap * .08; busy = this.dirty = true; }
    }
    if (this.animate && this.animate()) busy = this.dirty = true;
    if (this.dirty) this.draw();
    return busy;
  }

  draw() {
    if (!this.ready || this.lost) return;
    const gl = this.gl, u = this.u, l = this.loc;
    gl.uniform4fv(l.cover, this.cover);
    gl.uniform2f(l.move, this.at[0] * this.strength, this.at[1] * this.strength * .6);
    for (const n of ['mixing', 'wipe', 'sharp', 'text', 'glow']) gl.uniform1f(l[n], u[n]);
    gl.uniform3fv(l.ink, u.ink); gl.uniform3fv(l.lens, u.lens);
    gl.uniform1f(l.aspect, this.w / this.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.dirty = false;
    if (!this.shown) { this.shown = true; this.el.classList.add('live'); }
  }
}

// Parallax follows the pointer on a desktop and the scroll position on a phone.
addEventListener('pointermove', e => {
  if (calm.matches || e.pointerType !== 'mouse') return;
  for (const s of stages) if (s.seen) { s.aim = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }
  wake();
}, { passive: true });
addEventListener('scroll', () => {
  if (calm.matches || matchMedia('(hover: hover)').matches) return;
  for (const s of stages) if (s.seen) {
    const r = s.el.getBoundingClientRect();
    s.aim = [s.aim[0], Math.max(-1, Math.min(1, (r.top + r.height / 2) / innerHeight * 2 - 1))];
  }
  wake();
}, { passive: true });
