// The logo as a place. Three letters stand on black water, 28 units thick, and the second o
// is a real light you can carry. Everything is one fragment shader: the letters are a distance
// field, the shadows are traced through it, and the haze between the letters carries the rays.
const LIGHT_VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const LIGHT_FRAG = `
precision highp float;
uniform vec2 size;
uniform float t, focal, power, flood, R, haze, ready, sink;
uniform vec3 eye, L;
uniform mat3 look;

const float T = .14;                       // half the stroke, so each letter is as deep as it is thick
float hash(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float hash3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}

// n, o and r: every one is a circle of radius 36 stroked 28 wide.
float word(vec2 p){
  p.y += sink;                             // the letters can go down into the water
  float up = max(p.y - .5, 0.);
  float n = length(vec2(p.x - .5, up));
  float o = length(p - vec2(1.59, .5));
  float r = length(vec2(min(p.x - 3.77, 0.), up));
  return min(min(abs(n - .36), abs(o - .36)) - T, max(abs(r - .36) - T, p.x - 3.87));
}
float map(vec3 p){
  vec2 w = vec2(word(p.xy), abs(p.z) - T) + .012;
  return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .012;
}
vec3 normal(vec3 p){
  vec2 e = vec2(.002, 0.);
  return normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx)));
}
vec2 box(vec3 o, vec3 d){                  // where a ray is near the letters
  vec3 a = (vec3(-.02, -.02, -T - .02) - o) / d, b = (vec3(3.89, 1.02 - sink, T + .02) - o) / d, n = min(a, b), f = max(a, b);
  return vec2(max(max(n.x, n.y), max(n.z, 0.)), min(f.x, min(f.y, f.z)));
}
float trace(vec3 o, vec3 d, float far, int steps){
  vec2 b = box(o, d); if (b.x > b.y) return -1.;
  float s = b.x; far = min(far, b.y);
  for (int i = 0; i < 44; i++) { if (i >= steps || s > far) break; float h = map(o + d * s); if (h < .0025) return s; s += h; }
  return -1.;
}
// How much of the light reaches a point.
float seen(vec3 p){
  vec3 d = p - L; float len = length(d); d /= len;
  vec2 b = box(L, d); if (b.x > b.y) return 1.;
  float s = max(b.x, R * .9), end = min(b.y, len - .01), open = 1.;
  for (int i = 0; i < SHADOW; i++) {
    if (s > end) break;
    float h = map(L + d * s);
    open = min(open, .5 + .5 * h * len / (max(R, .04) * .55 * max(len - s, .02) + .002)); 
    if (open < .02) return 0.;
    s += clamp(abs(h), .018, .3);
  }
  open = clamp(open, 0., 1.); return open * open * (3. - 2. * open);
}
vec2 ball(vec3 o, vec3 d){ vec3 c = o - L; float b = dot(c, d), h = b * b - dot(c, c) + R * R; return h < 0. ? vec2(-1.) : vec2(-b - sqrt(h), -b + sqrt(h)); }

const vec3 AMBER = vec3(1., .40, .045);
vec3 sky(vec3 d){ return mix(vec3(.0030, .0066, .0175), vec3(.0006, .0012, .0040), smoothstep(0., .42, abs(d.y))); }

vec3 surface(vec3 p, vec3 d){
  vec3 n = normal(p), l = L - p; float r2 = dot(l, l); l /= sqrt(r2);
  float lit = max(dot(n, l), 0.) * seen(p + n * .006) * power / (r2 + .05);
  vec3 h = normalize(l - d); float sheen = pow(max(dot(n, h), 0.), 48.);
  vec3 c = AMBER * lit * (.17 + sheen * 1.1);
  float rim = pow(1. - max(dot(n, -d), 0.), 4.);
  c += vec3(.05, .10, .22) * (pow(max(dot(n, normalize(vec3(-.45, .8, .12))), 0.), 3.) * .10 + rim * .10);   // the night itself
  return c + vec3(.0004, .0007, .0017);
}
vec3 sun(vec3 o, vec3 d, float at){
  vec3 n = (o + d * at - L) / R; float f = max(dot(n, -d), 0.);
  return mix(vec3(1.7, .50, .035), vec3(4.2, 2.3, .75), pow(f, 1.4)) * mix(.55, 1., smoothstep(.0, .5, power)) + AMBER * .3;
}
// Glow without shadows, exact, for the reflection.
float glow(vec3 o, vec3 d, float far){
  vec3 q = o - L; float b = dot(d, q), h = sqrt(max(dot(q, q) - b * b, .0004));
  return (atan((far + b) / h) - atan(b / h)) / h;
}

void main(){
  vec2 uv = (gl_FragCoord.xy - .5 * size) / size.y;
  vec3 d = normalize(look * vec3(uv, focal)), o = eye, c;
  float grain = hash(gl_FragCoord.xy + fract(t) * 61.);
  float floor_ = d.y < 0. ? -o.y / d.y : 60., far = min(floor_, 60.);
  float hit = trace(o, d, far, STEPS); vec2 b = ball(o, d);
  if (b.x < 0. && b.y > 0.) b.x = 0.;
  bool orb = b.y > 0. && b.x < far && (hit < 0. || b.x < hit);
  float end = far;
  if (orb) { end = b.x; c = sun(o, d, b.x); }
  else if (hit > 0.) { end = hit; c = surface(o + d * hit, d); }
  else if (floor_ < 60.) {                                    // black water
    vec3 p = o + d * floor_;
    float near = exp(-floor_ * .16), w = t * .35;
    vec2 rip = vec2(noise(vec3(p.xz * vec2(5., 11.), w)) - .5, noise(vec3(p.xz * vec2(4., 13.) + 9., w * 1.2)) - .5) * .045 * near;
    rip += vec2(0., noise(vec3(p.xz * vec2(1.4, 3.), w)) - .5) * .02;
    vec3 n = normalize(vec3(rip.x, 1., rip.y)), rd = reflect(d, n); rd.y = abs(rd.y);
    float fres = .045 + .955 * pow(1. - max(dot(n, -d), 0.), 5.);
    float rh = trace(p, rd, 8., STEPS / 2); vec2 rb = ball(p, rd);
    vec3 m = sky(rd) * 1.4;
    if (rb.x > 0. && (rh < 0. || rb.x < rh)) m = sun(p, rd, rb.x);
    else if (rh > 0.) m = surface(p + rd * rh, rd);
    m += AMBER * glow(p, rd, rh > 0. ? rh : 9.) * power * haze * .022;
    vec3 l = L - p; float r2 = dot(l, l);
    float wet = max(l.y, 0.) / sqrt(r2) * seen(p + vec3(0., .004, 0.)) * power / (r2 + .06);
    c = mix(m * (fres + .10) + AMBER * wet * .26 * (.7 + .6 * noise(vec3(p.xz * vec2(3., 9.), w))), sky(d), smoothstep(5., 26., floor_));
  } else c = sky(d);

  // The haze, a sample at a time.
  float reach = min(end, 11.), first = max(0., length(o - L) - 3.6), stepv = max(reach - first, 0.) / float(HAZE), sum = 0.;
  for (int i = 0; i < HAZE; i++) {
    float s = first + (float(i) + grain) * stepv; vec3 p = o + d * s, q = p - L; float r2 = dot(q, q);
    float thick = (.42 + 1.05 * noise(p * vec3(1.7, 2.3, 1.7) + vec3(t * .06, -t * .03, t * .05))) * exp(-max(p.y, 0.) * .32);
    sum += thick * seen(p) / (r2 + .02 + R * R * .4) * exp(-r2 * .10);
  }
  c = c * exp(-end * .035) + AMBER * sum * stepv * power * haze * .066;
  c += vec3(.0010, .0022, .0060) * (1. - exp(-end * .10));

  c *= 1. - .30 * dot(uv, uv);
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);          // film curve
  c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
  c += (hash(gl_FragCoord.yx + fract(t * 1.7) * 37.) - .5) * .022;   // grain, so the dark never bands
  c = mix(c, vec3(1., .69, 0.), flood);
  gl_FragColor = vec4(c * ready, 1.);
}`;

class Light {
  static SEAT = [2.68, .5];
  constructor(canvas) {
    this.c = canvas;
    this.xy = [...Light.SEAT]; this.v = [0, 0]; this.want = [...Light.SEAT]; this.r = .5;
    this.cam = { x: 1.935, y: .62, z: 4.6, tx: 1.935, ty: .5, f: 1.35, sway: 1 };
    this.power = 1; this.flood = 0; this.haze = 1; this.ready = 1; this.sink = 0; this.tilt = [0, 0]; this.lean = [0, 0]; this.scale = 1; this.slow = 0;
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }) || canvas.getContext('webgl', { alpha: false, antialias: false });
    if (!gl) return;
    this.build(matchMedia('(pointer: coarse)').matches ? { STEPS: 26, SHADOW: 9, HAZE: 11 } : { STEPS: 36, SHADOW: 13, HAZE: 18 });
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    this.sizer = new ResizeObserver(() => this.resize()); this.sizer.observe(canvas);
  }
  build(q) {
    const gl = this.gl, prog = gl.createProgram(), head = Object.entries(q).map(([k, v]) => `#define ${k} ${v}\n`).join('');
    for (const [type, src] of [[gl.VERTEX_SHADER, LIGHT_VERT], [gl.FRAGMENT_SHADER, head + LIGHT_FRAG]]) {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    this.l = {}; for (const n of ['size', 't', 'focal', 'power', 'flood', 'R', 'haze', 'ready', 'sink', 'eye', 'L', 'look']) this.l[n] = gl.getUniformLocation(prog, n);
  }
  // The letters as the shader sees them, for the way the light moves round them.
  static word(x, y) {
    const up = Math.max(y - .5, 0), n = Math.hypot(x - .5, up), o = Math.hypot(x - 1.59, y - .5), r = Math.hypot(Math.min(x - 3.77, 0), up);
    return Math.min(Math.min(Math.abs(n - .36), Math.abs(o - .36)) - .14, Math.max(Math.abs(r - .36) - .14, x - 3.87));
  }
  resize() {
    const w = this.c.clientWidth, h = this.c.clientHeight; if (!w || !this.gl) return;
    const cap = matchMedia('(pointer: coarse)').matches ? 520000 : 1300000, k = Math.min(devicePixelRatio || 1, Math.sqrt(cap / (w * h))) * this.scale;
    this.c.width = Math.max(2, Math.round(w * k)); this.c.height = Math.max(2, Math.round(h * k));
    this.gl.viewport(0, 0, this.c.width, this.c.height); this.dirty = true;
  }
  // Slow device: draw fewer pixels rather than fewer frames.
  pace(ms) {
    this.slow = this.slow * .92 + Math.min(ms, 120) * .08;
    if (this.slow > 24 && this.scale > .45 && !this.rest) { this.scale *= .82; this.slow = 16; this.rest = 30; this.resize(); }
    if (this.rest) this.rest--;
  }
  eye() {
    const c = this.cam, ex = c.x + this.lean[0] * .55 * c.sway, ey = Math.max(.12, c.y - this.lean[1] * .22 * c.sway), ez = c.z;
    let f = [c.tx - ex, c.ty - ey, (c.tz || 0) - ez]; const m = Math.hypot(...f); f = f.map(a => a / m);
    const r = [-f[2], 0, f[0]], rl = Math.hypot(...r); r[0] /= rl; r[2] /= rl;
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    return { e: [ex, ey, ez], r, u, f };
  }
  // Screen point (-1 to 1) to a place in the plane of the letters.
  aim(nx, ny) {
    const { e, r, u, f } = this.eye(), a = this.c.clientWidth / this.c.clientHeight, x = nx * a / 2, y = -ny / 2, F = this.cam.f;
    const d = [0, 1, 2].map(i => r[i] * x + u[i] * y + f[i] * F), s = -e[2] / d[2];
    return [e[0] + d[0] * s, e[1] + d[1] * s];
  }
  step(dt) {
    const k = Math.min(dt, .05) * 60;
    for (const i of [0, 1]) {
      this.v[i] += (this.want[i] - this.xy[i]) * .016 * k; this.v[i] *= Math.pow(.84, k); this.xy[i] += this.v[i] * k;
      this.lean[i] += (this.tilt[i] - this.lean[i]) * .045 * k;
    }
    const home = Math.hypot(this.xy[0] - Light.SEAT[0], this.xy[1] - Light.SEAT[1]), q = Math.min(1, Math.max(0, (home - .02) / .55)), R = this.small ?? (.5 - .4 * q * q * (3 - 2 * q));
    this.r += (R - this.r) * Math.min(1, .16 * k); this.seated = home < .06;
  }
  draw(t) {
    const gl = this.gl, l = this.l; if (!gl || this.lost) return;
    const { e, r, u, f } = this.eye(), [x, y] = this.xy, R = this.r;
    const near = Light.word(x, y + this.sink), q = Math.min(1, Math.max(0, (R + .1 - near) / .12)), z = this.r > .3 ? 0 : (.18 + R) * q * q * (3 - 2 * q);   // it steps out in front of a letter to pass it
    gl.uniform2f(l.size, this.c.width, this.c.height); gl.uniform1f(l.t, t % 600); gl.uniform1f(l.focal, this.cam.f);
    gl.uniform1f(l.power, this.power); gl.uniform1f(l.flood, this.flood); gl.uniform1f(l.haze, this.haze); gl.uniform1f(l.ready, this.ready); gl.uniform1f(l.sink, this.sink);
    gl.uniform1f(l.R, Math.max(.02, R)); gl.uniform3f(l.eye, ...e); gl.uniform3f(l.L, x, Math.max(y, R * .9 + .02), z);
    gl.uniformMatrix3fv(l.look, false, [...r, ...u, ...f]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
